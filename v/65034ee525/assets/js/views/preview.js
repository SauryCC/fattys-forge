// Live layout preview of a piece as SVG: the customer's own photo crop and text, on a
// simulated metal blank. The photo is shown in one ink tone so nobody expects color printing,
// but this is a layout preview only — it does not simulate the line engraving itself.
import { getPhoto, engravedFrom } from "../lib/photo-store.js";
import { layout } from "../lib/crop.js";
import { RELIEF } from "../lib/engrave.js";
import { reliefImages, photoImage } from "../lib/relief.js";
import { engravingFor, templateFor, wordRows } from "../lib/engraving.js";
import { outline, hole as holeOf } from "../lib/shapes.js";
import { TAG_LETTERS } from "../config/tag-widths.js";
import { esc } from "../lib/format.js";

// The engraving font is only used here. Asking for it now means it is there before the first preview is drawn.
if (typeof document !== "undefined") document.fonts?.load('600 30px "ShopEngrave"').catch(() => {});

let n = 0;

// Metal tones measured on the product pictures (top to bottom), so the preview and the pictures show the same metal.
// `aged` is Relief: the field inside the rim, the rim itself, and the tones of the engraving from its deepest to its highest spot.
const METAL = {
  gold: { stops: ["#fbd49c", "#f9ce92", "#f4c784", "#dcae68", "#ad8546"], edge: ["#fff1d6", "#6e5120"], brush: "#6b4a22", ink: "#1a120a", inkRGB: [0.102, 0.071, 0.039] },
  silver: { stops: ["#fbf9f9", "#f8f6f5", "#eeecec", "#cfcdcb", "#9a9896"], edge: ["#ffffff", "#4e4c4b"], brush: "#3b3a3a", ink: "#151515", inkRGB: [0.082, 0.082, 0.082] },
  aged: { stops: ["#e9c594", "#dcb482", "#c99f6e", "#b48958", "#8f683d"], edge: ["#f6dcae", "#5a3b1a"], brush: "#5a3416", ink: "#321a08", rim: ["#f3d6a4", "#e2bd87", "#bb935f", "#8c6636"], tone: [[0.17, 0.29, 0.42, 0.6, 0.79, 0.89, 0.97], [0.085, 0.175, 0.275, 0.45, 0.625, 0.735, 0.87], [0.015, 0.075, 0.15, 0.275, 0.43, 0.55, 0.71]] },
};
// Shown until there is a photo: a paw print, because the piece is for any pet. Drawn on 64 x 64.
const PAW = '<ellipse cx="32" cy="43" rx="14.5" ry="11.5"/><ellipse cx="12" cy="29" rx="5.6" ry="7.4" transform="rotate(-24 12 29)"/><ellipse cx="24.5" cy="17.5" rx="5.8" ry="8" transform="rotate(-7 24.5 17.5)"/><ellipse cx="39.5" cy="17.5" rx="5.8" ry="8" transform="rotate(7 39.5 17.5)"/><ellipse cx="52" cy="29" rx="5.6" ry="7.4" transform="rotate(24 52 29)"/>';

const PAW_TOP = 9.5, PAW_HIGH = 45; // where the print stands on its 64 x 64

/** The window of the tag with two on it: an arch, open below because the picture runs down to the rim. */
const arch = ({ x, y, w, h, arch: a }) => `M${x} ${y + h}V${y + a}A${w / 2} ${a} 0 0 1 ${x + w} ${y + a}V${y + h}`;

/** Fades the photo out towards the edge of that window. Two gradients that meet at one height: cheaper than a blur, and the same in every browser. */
function archMask(id, { x, y, w, h, arch: a, fade }) {
  const white = (at, seen) => `<stop offset="${at.toFixed(4)}" stop-color="#fff" stop-opacity="${seen}"/>`;
  return `<radialGradient id="${id}u" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${x + w / 2} ${y + a}) scale(${w / 2} ${a})">${white(1 - (2 * fade) / w, 1)}${white(1, 0)}</radialGradient>
    <linearGradient id="${id}v">${white(0, 0)}${white(fade / w, 1)}${white(1 - fade / w, 1)}${white(1, 0)}</linearGradient>
    <mask id="${id}w" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><path d="M${x} ${y + a}A${w / 2} ${a} 0 0 1 ${x + w} ${y + a}Z" fill="url(#${id}u)"/><rect x="${x}" y="${y + a - 0.5}" width="${w}" height="${h - a + 0.5}" fill="url(#${id}v)"/></mask>`;
}

/** The words beside the two of them. Every line is as wide as on the finished tag, whichever typeface the device has for it. */
function wordsEl(rows, x, ink) {
  return rows.map(({ what, text, top, height, width }) => {
    if (what === "paw") {
      const middle = (top + height * 0.56).toFixed(2), free = height * 1.02, side = (width / 2 - free).toFixed(2);
      return `<path d="M${x - width / 2} ${middle}h${side}M${x + free} ${middle}h${side}" stroke="${ink}" stroke-width="1.6"/><g transform="translate(${x} ${top.toFixed(2)}) scale(${(height / PAW_HIGH).toFixed(4)}) translate(-32 ${-PAW_TOP})" fill="${ink}">${PAW}</g>`;
    }
    return `<text x="${(x - width / 2).toFixed(2)}" y="${(top + height).toFixed(2)}" font-size="${(height / TAG_LETTERS[what].em).toFixed(2)}" textLength="${width.toFixed(2)}" lengthAdjust="spacingAndGlyphs" fill="${ink}" class="tag-${what}">${esc(text)}</text>`;
  }).join("");
}

function textEl(str, ln, ink) {
  if (!str) return "";
  return `<text x="${ln.x}" y="${ln.baseline}" font-size="${ln.fontSize}" letter-spacing="${(ln.letterSpacing || 0) * ln.fontSize}" text-anchor="middle" fill="${ink}" class="engrave-text">${esc(str)}</text>`;
}

/**
 * @param {object} o
 *  product, design, side ("front"|"back"), safeArea, color (show the photo in its own colors), label, cls
 */
export function pieceSVG({ product, design, side = "front", safeArea = false, color = false, label = "", cls = "" }) {
  const id = `pv${++n}`;
  const t = templateFor(product, design.options);
  const [vw, vh] = t.viewBox;
  const relief = design.options?.tier === "relief";
  const m = relief ? METAL.aged : METAL[design.options?.finish] || METAL.silver;
  const e = engravingFor(product, design);
  const shape = outline(t);
  const hole = holeOf(t);
  const photo = getPhoto(design.photoId);
  let body = "", under = ""; // under: lies below the rim, which covers its edge

  if (side === "front" && t.front.photo) {
    const p = t.front.photo, { words } = t.front, middle = p.x + p.w / 2;
    if (photo) {
      const inside = color ? photoImage(photo.url, layout(photo, design.crop, p.w, p.h)) : reliefImages(photo, design.crop, [p.w, p.h], m.tone, `url(#${id}r)`);
      under = `<g mask="url(#${id}w)"><g transform="translate(${p.x} ${p.y})">${inside}</g></g>`;
    } else {
      under = `<path d="${arch(p)}" fill="${m.ink}" fill-opacity=".07" stroke="${m.ink}" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="5 5"/>
        <g fill="${m.ink}" fill-opacity=".17"><circle cx="${middle}" cy="92" r="27"/><path d="M${middle - 62} 262c0-84 18-130 62-130s62 46 62 130z"/></g><g transform="translate(${middle} 194) scale(1.15) translate(-32 -32)" fill="${m.ink}" fill-opacity=".3">${PAW}</g>`;
    }
    if (safeArea) {
      under += `<path d="${arch(p)}" fill="none" stroke="#0b6b4f" stroke-width="1.6" stroke-dasharray="4 4"/>`;
      const all = wordRows(words, { name: "A", small: "A" }), top = all[0].top - 4, end = all.at(-1).top + all.at(-1).height + 4; // the room when every line is there
      body += `<rect x="${words.x - words.name.maxWidth / 2 - 2}" y="${top.toFixed(1)}" width="${words.name.maxWidth + 4}" height="${(end - top).toFixed(1)}" fill="none" stroke="#0b6b4f" stroke-width="1.2" stroke-dasharray="4 4" rx="3"/>`;
    }
    body += wordsEl(wordRows(words, e.front), words.x, m.ink);
  } else if (side === "front") {
    const p = t.front.portrait;
    const toRim = !!t.tab; // the raised rim already shows where the portrait ends
    if (photo) {
      const D = p.r * 2;
      const inside = relief && !color ? reliefImages(photo, design.crop, [D, D], m.tone, `url(#${id}r)`) : photoImage(color ? photo.url : engravedFrom(photo), layout(photo, design.crop, D), color ? "" : `filter="url(#${id}k)"`);
      body += `<g clip-path="url(#${id}c)"><g transform="translate(${p.cx - p.r} ${p.cy - p.r})">${inside}</g></g>`;
      body += `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="none" stroke="${m.ink}" stroke-opacity=".25" stroke-width="1"/>`;
    } else if (!design.textOnly) {
      if (!toRim) body += `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="${m.ink}" fill-opacity=".07" stroke="${m.ink}" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="5 5"/>`;
      body += `<g transform="translate(${p.cx} ${p.cy}) scale(${(p.r / 46).toFixed(3)}) translate(-32 -32)" fill="${m.ink}" fill-opacity=".22">${PAW}</g>`;
    }
    if (t.front.name) body += textEl(e.front.name, t.front.name, m.ink);
    if (safeArea) {
      if (!toRim) body += `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="none" stroke="#0b6b4f" stroke-width="1.6" stroke-dasharray="4 4"/>`;
      if (t.front.name) body += safeRect(t.front.name);
    }
  } else {
    t.back.lines.forEach((ln, i) => {
      body += textEl(e.back.lines[i], ln, m.ink);
      if (safeArea) body += safeRect(ln, ln.fontSize * 0.26);
    });
  }

  const g = m.stops;
  // Relief: a raised rim along the outline and the loop, with the dark edge of the cut inside it. Thick lines, cut off at the outline.
  // The rim is only on the front; the back is flat.
  const rim = relief && side === "front", round = side === "front" && t.front.portrait;
  const band = (color, w) => `<path d="${shape}" fill="none" stroke="${color}" stroke-width="${w * 2}"/><circle cx="${t.hole.cx}" cy="${t.hole.cy}" r="${t.hole.r}" fill="none" stroke="${color}" stroke-width="${w * 2}"/>`;
  return `<svg class="piece ${cls}" viewBox="-6 -6 ${vw + 12} ${vh + 12}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="${id}m" x1=".3" y1="0" x2=".7" y2="1">
      <stop offset="0" stop-color="${g[0]}"/><stop offset=".22" stop-color="${g[1]}"/><stop offset=".52" stop-color="${g[2]}"/><stop offset=".78" stop-color="${g[3]}"/><stop offset="1" stop-color="${g[4]}"/>
    </linearGradient>
    <pattern id="${id}g" width="40" height="3.4" patternUnits="userSpaceOnUse" fill="none" stroke-width=".5"><path d="M0 .6h40M0 2.5h40" stroke="#fff" stroke-opacity=".13"/><path d="M0 1.6h40" stroke="${m.brush}" stroke-opacity=".06"/></pattern>
    <linearGradient id="${id}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.edge[0]}"/><stop offset="1" stop-color="${m.edge[1]}"/></linearGradient>
    ${round ? `<clipPath id="${id}c"><circle cx="${round.cx}" cy="${round.cy}" r="${round.r}"/></clipPath>` : ""}
    ${under ? archMask(id, t.front.photo) : ""}
    ${rim ? `<clipPath id="${id}o"><path d="${shape} ${hole}" clip-rule="evenodd"/></clipPath><linearGradient id="${id}q" x1=".25" y1="0" x2=".75" y2="1">${m.rim.map((c, i) => `<stop offset="${i / (m.rim.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>` : ""}
    ${relief ? reliefFilter(`${id}r`, m.tone) : `<filter id="${id}k" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 ${m.inkRGB[0]} 0 0 0 0 ${m.inkRGB[1]} 0 0 0 0 ${m.inkRGB[2]} -.2126 -.7152 -.0722 0 1"/><feComponentTransfer><feFuncA type="gamma" amplitude="1.15" exponent="1.35" offset="-.04"/></feComponentTransfer></filter>`}
    <filter id="${id}s" x="-10%" y="-10%" width="130%" height="140%"><feDropShadow dx="2" dy="5" stdDeviation="5" flood-color="rgb(var(--ink))" flood-opacity=".22"/></filter>
  </defs>
  <path d="${shape} ${hole}" fill-rule="evenodd" fill="url(#${id}m)" filter="url(#${id}s)"/>
  ${under ? `<path d="${shape} ${hole}" fill-rule="evenodd" fill="url(#${id}g)"/><g clip-path="url(#${id}o)">${under}</g>` : ""}
  ${rim ? `<g clip-path="url(#${id}o)">${band("#5a3416", t.rim + 2.4)}${band(`url(#${id}q)`, t.rim)}</g>` : ""}
  <path d="${shape} ${hole}" fill-rule="evenodd" fill="${under ? "none" : `url(#${id}g)`}" stroke="url(#${id}e)" stroke-width="2.4"/>
  ${body}
</svg>`;
}

/** The photo as a relief: its lights and darks become heights lit from the top left, in the tones of the aged metal. Shown until lib/relief.js has the finished picture. */
function reliefFilter(id, tone) {
  const table = (v) => `type="table" tableValues="${v.join(" ")}"`;
  return `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 0 0 0 1 0" result="g"/><feColorMatrix in="g" type="luminanceToAlpha"/><feGaussianBlur stdDeviation="${RELIEF.soft}" result="h"/><feDiffuseLighting in="h" surfaceScale="${RELIEF.depth}" diffuseConstant="${RELIEF.light}" lighting-color="#fff" result="l"><feDistantLight azimuth="${RELIEF.azimuth}" elevation="${RELIEF.elevation}"/></feDiffuseLighting><feComponentTransfer in="g" result="t"><feFuncR ${table(tone[0])}/><feFuncG ${table(tone[1])}/><feFuncB ${table(tone[2])}/></feComponentTransfer><feComposite in="t" in2="l" operator="arithmetic" k1="${RELIEF.shaded}" k2="${RELIEF.base}"/></filter>`;
}

/** The room for one line of text. `below` is the space under the baseline, for letters like g and y. */
function safeRect(ln, below = 3) {
  const h = ln.fontSize * 0.8;
  return `<rect x="${ln.x - ln.maxWidth / 2}" y="${(ln.baseline - h).toFixed(1)}" width="${ln.maxWidth}" height="${(h + below).toFixed(1)}" fill="none" stroke="#0b6b4f" stroke-width="1.2" stroke-dasharray="4 4" rx="3"/>`;
}

/** The note under a preview. The samples are the one case where the finished artwork is there already. A photo of two is shown with its background, which
    the finished artwork doesn't have. */
export function previewNote(design) {
  const photo = getPhoto(design.photoId);
  if (photo?.art) return "Sample artwork, drawn from this photo. Engraving detail may vary.";
  if (photo?.cutOut) return "Sample artwork. Engraving detail may vary.";
  return design.options?.who === "duo" && photo ? "Layout preview only. Your artwork leaves out the background. Engraving detail may vary." : "Layout preview only. Engraving detail may vary.";
}

export function describeSide(product, design, side) {
  const e = engravingFor(product, design);
  if (side === "front" && e.front.always) {
    const photo = getPhoto(design.photoId);
    return `Layout preview, front: ${photo ? (photo.cutOut ? "the sample drawing" : "your photo of you and your pet") : "an empty place for a photo of you and your pet"}, beside it the words ${[e.front.name, e.front.small, e.front.always].filter(Boolean).join(", ")}`;
  }
  if (side === "front") {
    const parts = [getPhoto(design.photoId)?.art ? "the sample artwork in the portrait area" : design.photoId ? "your photo in the portrait area" : "an empty portrait area"];
    if (e.front.name) parts.push(`the name ${e.front.name}`);
    return `Layout preview, front: ${parts.join(" and ")}`;
  }
  const lines = e.back.lines.filter(Boolean);
  return `Layout preview, back: ${lines.length ? lines.join(", ") : "blank"}`;
}
