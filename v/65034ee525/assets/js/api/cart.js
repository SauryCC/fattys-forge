// Bag interface. LocalCart keeps lines in memory for this tab and mirrors the shape of
// Shopify's Ajax Cart API (items[].key, quantity, properties) so a ShopifyCart adapter can
// replace it (docs/shopify-migration.md). Every line owns exactly one design: photo, crop and
// engraving are bound to the line, never to the whole bag. Lines are never merged, and a line is always one piece:
// each photo makes one piece, so there is no quantity to choose and the same photo can’t be in the bag twice.
import { getProduct, findVariant, completeOptions } from "./catalog.js";
import { getPhoto, retain, release } from "../lib/photo-store.js";
import { engravingFor } from "../lib/engraving.js";

const listeners = new Set();
let lines = [];
let lastRemoved = null; // single-step undo
const inflight = new Map();

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

function emit() {
  const snap = getCart();
  listeners.forEach((fn) => fn(snap));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** A copy of a design with every option set, also when it was saved before the shop had that option. */
const complete = (product, design) => ({ ...clone(design), options: completeOptions(product, design.options) });

function decorate(saved) {
  const product = getProduct(saved.productHandle);
  const line = { ...saved, design: complete(product, saved.design) };
  const variant = findVariant(product, line.design.options);
  const unitPrice = variant ? variant.price : null;
  return {
    ...clone(line),
    title: product.title,
    unitPrice,
    linePrice: unitPrice == null ? null : unitPrice,
    // Shopify-style line item properties. Keys starting with "_" are hidden from the buyer at checkout.
    properties: lineProperties(product, line),
  };
}

export function lineProperties(product, line) {
  const e = engravingFor(product, line.design);
  const props = { _design_id: line.design.designId };
  if (line.design.photoId) props._photo_ref = "pending-private-upload"; // real file reference is assigned server-side
  if (e.front.name) props["Front name"] = e.front.name;
  if (e.front.small) props["Front small line"] = e.front.small;
  if (e.front.always) props["Front fixed text"] = e.front.always;
  e.back.lines.forEach((l, i) => {
    if (l) props[`Back line ${i + 1}`] = l;
  });
  return props;
}

export function getCart() {
  const items = lines.map(decorate);
  return {
    items,
    item_count: items.reduce((n, l) => n + l.quantity, 0),
    total_price: items.reduce((n, l) => n + (l.linePrice || 0), 0),
    canUndo: !!lastRemoved,
    lastRemovedTitle: lastRemoved ? getProduct(lastRemoved.productHandle).title : null,
  };
}

export function getLine(key) {
  const l = lines.find((x) => x.key === key);
  return l ? decorate(l) : null;
}

export const PHOTO_TAKEN = "This photo is already in your bag, and each photo makes one piece. Choose a different photo.";

const samePhoto = (a, b) => !!a && !!b && a.source !== "sample" && (a.id === b.id || (!!a.fingerprint && a.fingerprint === b.fingerprint));

/** Is there already a piece with this photo in the bag? The same file added twice counts as one photo. The shop’s sample is there to try things out, so it is left alone. */
export function photoTaken(photoId, exceptKey = null) {
  return lines.some((l) => l.key !== exceptKey && samePhoto(getPhoto(photoId), getPhoto(l.design.photoId)));
}

/** A removed piece can’t come back once its photo is used for another one. */
function forgetRemoved(photoId) {
  if (lastRemoved && samePhoto(getPhoto(photoId), getPhoto(lastRemoved.design.photoId))) dropUndo();
}

/**
 * Add a confirmed design as a new line. Idempotent on designId: repeated clicks or retries
 * return the existing line instead of creating a duplicate.
 */
export async function addLine(design) {
  const key = design.designId;
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    await tick();
    const existing = lines.find((l) => l.key === key);
    if (existing) return { line: decorate(existing), duplicate: true };
    const product = getProduct(design.productHandle);
    design = complete(product, design);
    const variant = findVariant(product, design.options);
    if (!variant || !variant.available) throw new Error("This combination isn’t available.");
    if (!design.confirmed) throw new Error("Please check the design and confirm it before adding it to your bag.");
    if (photoTaken(design.photoId)) throw new Error(PHOTO_TAKEN);
    const line = {
      key,
      productHandle: design.productHandle,
      quantity: 1,
      design: clone(design),
      addedAt: Date.now(),
    };
    if (line.design.photoId) retain(line.design.photoId, `line:${key}`);
    lines.push(line);
    forgetRemoved(line.design.photoId);
    emit();
    return { line: decorate(line), duplicate: false };
  })();
  inflight.set(key, p);
  try {
    return await p;
  } finally {
    inflight.delete(key);
  }
}

/** Replace the design of one line (edit). Other lines are untouched. */
export async function updateDesign(key, design) {
  await tick();
  const l = lines.find((x) => x.key === key);
  if (!l) throw new Error("That item is no longer in your bag.");
  const product = getProduct(l.productHandle);
  design = complete(product, design);
  const variant = findVariant(product, design.options);
  if (!variant || !variant.available) throw new Error("This combination isn’t available.");
  if (!design.confirmed) throw new Error("Please check the design and confirm it before saving.");
  if (photoTaken(design.photoId, key)) throw new Error(PHOTO_TAKEN);
  const old = l.design.photoId;
  l.design = clone({ ...design, designId: key });
  if (l.design.photoId) retain(l.design.photoId, `line:${key}`);
  if (old && old !== l.design.photoId) release(old, `line:${key}`);
  forgetRemoved(l.design.photoId);
  emit();
  return decorate(l);
}

export async function removeLine(key) {
  await tick();
  const i = lines.findIndex((x) => x.key === key);
  if (i < 0) return null;
  const [l] = lines.splice(i, 1);
  // keep the removed line's photo alive for one undo step
  if (lastRemoved?.design.photoId) release(lastRemoved.design.photoId, `trash:${lastRemoved.key}`);
  if (l.design.photoId) {
    retain(l.design.photoId, `trash:${l.key}`);
    release(l.design.photoId, `line:${l.key}`);
  }
  lastRemoved = { ...l, index: i };
  emit();
  return decorate(l);
}

export async function undoRemove() {
  await tick();
  if (!lastRemoved) return null;
  const { index, ...l } = lastRemoved;
  if (l.design.photoId) {
    retain(l.design.photoId, `line:${l.key}`);
    release(l.design.photoId, `trash:${l.key}`);
  }
  lines.splice(Math.min(index, lines.length), 0, l);
  lastRemoved = null;
  emit();
  return decorate(l);
}

export function dropUndo() {
  if (!lastRemoved) return;
  if (lastRemoved.design.photoId) release(lastRemoved.design.photoId, `trash:${lastRemoved.key}`);
  lastRemoved = null;
  emit();
}

export function _reset() {
  lines = [];
  lastRemoved = null;
  inflight.clear();
}

function tick() {
  // simulate the async boundary of a real cart API
  return new Promise((r) => setTimeout(r, 0));
}
