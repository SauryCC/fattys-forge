// Bag interface. LocalCart keeps lines in memory for this tab and mirrors the shape of
// Shopify's Ajax Cart API (items[].key, quantity, properties) so a ShopifyCart adapter can
// replace it (docs/shopify-migration.md). Every line owns exactly one design: photo, crop and
// engraving are bound to the line, never to the whole bag. Lines are never merged.
import { getProduct, findVariant, completeOptions, maxQuantity } from "./catalog.js";
import { retain, release } from "../lib/photo-store.js";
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
    linePrice: unitPrice == null ? null : unitPrice * line.quantity,
    // Shopify-style line item properties. Keys starting with "_" are hidden from the buyer at checkout.
    properties: lineProperties(product, line),
  };
}

export function lineProperties(product, line) {
  const e = engravingFor(product, line.design);
  const props = { _design_id: line.design.designId };
  if (line.design.photoId) props._photo_ref = "pending-private-upload"; // real file reference is assigned server-side
  if (e.front.name) props["Front name"] = e.front.name;
  e.back.lines.forEach((l, i) => {
    if (l) props[`Back line ${i + 1}`] = l;
  });
  if (line.relation?.type === "matching") props._matches_design = line.relation.sourceDesignId;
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

/**
 * Add a confirmed design as a new line. Idempotent on designId: repeated clicks or retries
 * return the existing line instead of creating a duplicate.
 */
export async function addLine(design, { quantity = 1, relation = null } = {}) {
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
    const line = {
      key,
      productHandle: design.productHandle,
      quantity: Math.max(1, Math.min(maxQuantity(), quantity)),
      design: clone(design),
      relation: relation ? clone(relation) : null,
      addedAt: Date.now(),
    };
    if (line.design.photoId) retain(line.design.photoId, `line:${key}`);
    lines.push(line);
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

export async function setQuantity(key, quantity) {
  await tick();
  const l = lines.find((x) => x.key === key);
  if (!l) return null;
  l.quantity = Math.max(1, Math.min(maxQuantity(), Math.round(quantity) || 1));
  emit();
  return decorate(l);
}

/** Replace the design of one line (edit). Other lines are untouched, even if they share a photo. */
export async function updateDesign(key, design) {
  await tick();
  const l = lines.find((x) => x.key === key);
  if (!l) throw new Error("That item is no longer in your bag.");
  const product = getProduct(l.productHandle);
  design = complete(product, design);
  const variant = findVariant(product, design.options);
  if (!variant || !variant.available) throw new Error("This combination isn’t available.");
  if (!design.confirmed) throw new Error("Please check the design and confirm it before saving.");
  const old = l.design.photoId;
  l.design = clone({ ...design, designId: key });
  if (l.design.photoId) retain(l.design.photoId, `line:${key}`);
  if (old && old !== l.design.photoId) release(old, `line:${key}`);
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
