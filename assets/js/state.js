// Session state for drafts (designs being customized). Memory only.
import { getProduct, defaultOptions, reconcile } from "./api/catalog.js";
import { addStaticPhoto, retain, release } from "./lib/photo-store.js";
import { emptyText, templateFor } from "./lib/engraving.js";
import { defaultCrop } from "./lib/crop.js";
import { uid } from "./lib/format.js";
import { SAMPLE } from "./config/store.js";
import { getLine } from "./api/cart.js";

const drafts = new Map();

export const SAMPLES = {
  fatty: () => addStaticPhoto({ key: "sample-fatty", url: SAMPLE.photo.src, width: 1200, height: 1500, source: "sample" }),
  cat: () => addStaticPhoto({ key: "sample-cat", url: SAMPLE.cat.src, width: 1200, height: 1500, source: "sample" }),
};

function newDesign(product) {
  return {
    designId: uid(),
    productHandle: product.handle,
    options: defaultOptions(product),
    photoId: null,
    crop: defaultCrop(),
    text: emptyText(),
    confirmed: false,
    textOnly: false,
  };
}

export function getDraft(handle) {
  if (!drafts.has(handle)) {
    const product = getProduct(handle);
    drafts.set(handle, { design: newDesign(product), mode: "new", editKey: null, addedKey: null, relation: null, side: "front", colorPhoto: false, reconfirm: false, touched: {} });
  }
  return drafts.get(handle);
}

export function owner(d) {
  return `draft:${d.design.designId}`;
}

export function setDraftPhoto(d, photoId, crop) {
  const prev = d.design.photoId;
  if (photoId) retain(photoId, owner(d));
  d.design.photoId = photoId;
  if (crop) d.design.crop = { ...crop };
  if (prev && prev !== photoId) release(prev, owner(d));
  changed(d);
}

/** A name has to go on the back when the piece has no room for it on the front. It takes the first free line; typed text is never dropped. */
function placeName(product, options, text) {
  const name = (text.name || "").trim();
  if (!name || product.kind === "bone" || templateFor(product, options).front.name) return;
  const line = ["line1", "line2"].find((k) => !(text[k] || "").trim());
  if (line) Object.assign(text, { [line]: name, name: "" });
}

/** Change one option of a draft. The others follow if the combination does not exist. */
export function setOption(d, product, key, value) {
  d.design.options = reconcile(product, { ...d.design.options, [key]: value }, key);
  placeName(product, d.design.options, d.design.text);
  changed(d);
}

/** Any change to the design after confirmation requires confirming again. */
export function changed(d) {
  if (d.design.confirmed) {
    d.design.confirmed = false;
    d.reconfirm = true;
  }
}

export function resetDraft(handle) {
  const d = drafts.get(handle);
  if (d?.design.photoId) release(d.design.photoId, owner(d));
  drafts.delete(handle);
  return getDraft(handle);
}

export function startEdit(lineKey) {
  const line = getLine(lineKey);
  if (!line) return null;
  const d = resetDraft(line.productHandle);
  d.design = JSON.parse(JSON.stringify(line.design));
  d.design.confirmed = true;
  d.mode = "edit";
  d.editKey = lineKey;
  d.relation = line.relation;
  if (d.design.photoId) retain(d.design.photoId, owner(d));
  return d;
}

/** Keychain design that reuses a tag's photo and crop. Phone is never carried over. */
export function matchingKeychainDesign(tagDesign, { finish, includeName }) {
  const product = getProduct("portrait-keychain");
  const d = newDesign(product);
  d.options = reconcile(product, { ...defaultOptions(product), tier: tagDesign.options.tier, finish: finish || tagDesign.options.finish }, "tier");
  d.photoId = tagDesign.photoId;
  d.crop = { ...tagDesign.crop };
  d.text = { ...emptyText(), name: includeName ? (tagDesign.text.name || "").trim() : "" };
  placeName(product, d.options, d.text);
  return d;
}

export function startMatchingDraft(tagDesign, opts) {
  const d = resetDraft("portrait-keychain");
  d.design = matchingKeychainDesign(tagDesign, opts);
  d.relation = { type: "matching", sourceDesignId: tagDesign.designId };
  if (d.design.photoId) retain(d.design.photoId, owner(d));
  return d;
}

export function hasUnsavedWork() {
  for (const d of drafts.values()) if (d.design.photoId && d.mode === "new" && !d.addedKey) return true;
  return false;
}
