// Session state for drafts (designs being customized). Memory only.
import { getProduct, defaultOptions, reconcile } from "./api/catalog.js";
import { addStaticPhoto, getPhoto, retain, release } from "./lib/photo-store.js";
import { emptyText, photoRatio, templateFor } from "./lib/engraving.js";
import { defaultCrop, firstCrop } from "./lib/crop.js";
import { uid } from "./lib/format.js";
import { SAMPLE } from "./config/store.js";
import { getLine } from "./api/cart.js";

const drafts = new Map();

/** The shop's samples: one pet for a round portrait, the two together for the tag that shows both. */
export const SAMPLES = {
  fatty: () => addStaticPhoto({ key: "sample-fatty", url: SAMPLE.photo.src, art: SAMPLE.photo.art, width: 1200, height: 1500, source: "sample", label: SAMPLE.photo.label, credit: SAMPLE.photo.credit, crop: SAMPLE.photo.crop, cropRatio: 1 }),
  duo: () => addStaticPhoto({ key: "sample-duo", url: SAMPLE.duo.src, width: SAMPLE.duo.w, height: SAMPLE.duo.h, source: "sample", label: SAMPLE.duo.label, credit: SAMPLE.duo.credit, crop: SAMPLE.duo.crop, cropRatio: photoRatio(getProduct("portrait-id-tag"), { who: "duo" }), cutOut: true }),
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
    drafts.set(handle, { design: newDesign(product), mode: "new", editKey: null, addedKey: null, side: "front", colorPhoto: false, reconfirm: false, touched: {} });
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

/** Change one option of a draft. The others follow if the combination does not exist. A photo that is seen through another window than before is laid out anew. */
export function setOption(d, product, key, value) {
  const before = photoRatio(product, d.design.options), photo = getPhoto(d.design.photoId);
  d.design.options = reconcile(product, { ...d.design.options, [key]: value }, key);
  const ratio = photoRatio(product, d.design.options);
  if (photo && ratio !== before) d.design.crop = firstCrop(photo, ratio);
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
  if (d.design.photoId) retain(d.design.photoId, owner(d));
  return d;
}

export function hasUnsavedWork() {
  for (const d of drafts.values()) if (d.design.photoId && d.mode === "new" && !d.addedKey) return true;
  return false;
}
