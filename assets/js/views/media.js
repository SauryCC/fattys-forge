// Responsive images with intrinsic sizes (no layout shift) and concept labels.
import { IMAGES } from "../config/images.js";
import { PHOTOS } from "../config/photos.js";
import { FINISHES } from "../config/store.js";
import { html } from "../lib/dom.js";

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
  const dir = `assets/img/${meta.dir || ""}`;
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
