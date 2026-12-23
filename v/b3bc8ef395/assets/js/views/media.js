// Responsive images with intrinsic sizes (no layout shift) and concept labels.
import { IMAGES } from "../config/images.js";
import { PHOTOS } from "../config/photos.js";
import { FINISHES, STORE } from "../config/store.js";
import { shippingNote } from "../api/catalog.js";
import { money } from "../lib/format.js";
import { html } from "../lib/dom.js";

/** Is this picture on the list? The brand drawings only are once the owner has approved some (tools/brand_art.py). */
export const hasPicture = (name) => name in IMAGES;

export function resolveImage(name, finish) {
  return name.replace("{finish}", finish || "gold");
}

/** Fill {finishName} in alt text: "Gold tone" at the start of the text, "gold tone" inside a sentence. */
export function fillFinish(text, finish) {
  const name = FINISHES[finish || "gold"]?.name || "";
  return (text || "").replace(/\{finishName\}/g, (_, at) => (at === 0 ? name : name.toLowerCase()));
}

/** `focus` is a CSS object-position ("50% 30%") for pictures whose frame crops them. */
export function picture(name, { alt, sizes = "100vw", eager = false, cls = "", finish, focus } = {}) {
  const key = resolveImage(name, finish);
  const meta = IMAGES[key] || PHOTOS[key];
  const altText = fillFinish(alt, finish);
  if (!meta) return html`<span class="img-missing">${altText}</span>`;
  const dir = `v/f01b582bac/assets/img/${meta.dir || ""}`;
  const set = (ext) => meta.widths.map((w) => `${dir}${key}-${w}.${ext} ${w}w`).join(", ");
  const mid = meta.widths[Math.min(1, meta.widths.length - 1)];
  const fallback = `${dir}${key}-${mid}.${meta.jpg ? "jpg" : "webp"}`;
  return html`<picture class="${cls}">
    <source type="image/webp" srcset="${set("webp")}" sizes="${sizes}">
    <img src="${fallback}" ${meta.jpg ? html`srcset="${set("jpg")}" sizes="${sizes}"` : ""} width="${meta.w}" height="${meta.h}" alt="${altText}"
      ${focus ? html`style="object-position:${focus}"` : ""} ${eager ? html`fetchpriority="high"` : html`loading="lazy"`} decoding="async">
  </picture>`;
}

export function conceptChip(text = "Concept preview") {
  return html`<span class="chip chip-concept">${text}</span>`;
}

/** Only for a photo of a finished piece. The text is required, so nothing is called real by default. */
export function realChip(text) {
  return text ? html`<span class="chip chip-real">${text}</span>` : "";
}

/** "Free shipping" beside a price, for the engraving styles that have it (STORE.shipping). */
export function shipChip(tier) {
  const note = shippingNote(tier);
  return note ? html`<span class="chip chip-ship">${note}</span>` : "";
}

/** A price with everything that has to stand next to it: free shipping where it applies, and the demo label. */
export function priceLine(cents, tier, { cls = "" } = {}) {
  if (cents == null) return html`<p class="price">Price coming soon</p>`;
  return html`<p class="price ${cls}"><span class="price-amount">${money(cents)}</span>${shipChip(tier)}${STORE.mode.demo ? html`<span class="demo-label">${STORE.mode.demoLabel}</span>` : ""}</p>`;
}
