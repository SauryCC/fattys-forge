// Responsive images with intrinsic sizes (no layout shift), and the labels of photos and prices.
import { IMAGES } from "../config/images.js";
import { PHOTOS } from "../config/photos.js";
import { FINISHES, STORE } from "../config/store.js";
import { shippingNote } from "../api/catalog.js";
import { dots, money } from "../lib/format.js";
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
  const dir = `v/f1837ae19c/assets/img/${meta.dir || ""}`;
  const set = (ext) => meta.widths.map((w) => `${dir}${key}-${w}.${ext} ${w}w`).join(", ");
  const mid = meta.widths[Math.min(1, meta.widths.length - 1)];
  const fallback = `${dir}${key}-${mid}.${meta.jpg ? "jpg" : "webp"}`;
  return html`<picture class="${cls}">
    <source type="image/webp" srcset="${set("webp")}" sizes="${sizes}">
    <img src="${fallback}" ${meta.jpg ? html`srcset="${set("jpg")}" sizes="${sizes}"` : ""} width="${meta.w}" height="${meta.h}" alt="${altText}"
      ${focus ? html`style="object-position:${focus}"` : ""} ${eager ? html`fetchpriority="high"` : html`loading="lazy"`} decoding="async">
  </picture>`;
}

/** Only for a photo of a finished piece. The text is required, so nothing is called real by default. Pictures without this label are 3D renders:
    the owner wants that said once, in the questions, and not under every picture (2026-12-25). */
export function realChip(text) {
  return text ? html`<span class="chip chip-real">${dots(text)}</span>` : "";
}

/** "Free shipping" beside a price, for the engraving styles that have it (STORE.shipping). */
export function shipChip(tier) {
  const note = shippingNote(tier);
  return note ? html`<span class="chip chip-ship">${note}</span>` : "";
}

/** A price with free shipping where it applies. `demo`: where a piece is chosen it also says that prices are demo prices; everywhere else the bar at the top of
    the page says it (owner, 2026-12-25). */
export function priceLine(cents, tier, { demo = false } = {}) {
  if (cents == null) return html`<p class="price">Price not set yet</p>`;
  return html`<p class="price"><span class="price-amount">${money(cents)}</span>${shipChip(tier)}${demo && STORE.mode.demo ? html`<span class="demo-label">${STORE.mode.demoLabel}</span>` : ""}</p>`;
}
