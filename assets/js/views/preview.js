// Live layout preview of a piece as SVG: the customer's own photo crop and text, on a
// simulated metal blank. The photo is shown in one ink tone so nobody expects color printing,
// but this is a layout preview only — it does not simulate the line engraving itself.
import { TEMPLATES } from "../config/templates.js";
import { getPhoto } from "../lib/photo-store.js";
import { layout } from "../lib/crop.js";
import { engravingFor } from "../lib/engraving.js";
import { esc } from "../lib/format.js";

// The engraving font is only used here. Asking for it now means it is there before the first preview is drawn.
if (typeof document !== "undefined") document.fonts?.load('600 30px "MorrowEngrave"').catch(() => {});

let n = 0;

// Metal tones measured on the product pictures (tag and disc, top to bottom), so the preview and the pictures show the same metal.
const METAL = {
  gold: { stops: ["#ecdac4", "#f5e8d8", "#e0caad", "#cfb28c", "#b8965f"], edge: ["#fff6ea", "#8a683b"], brush: "#6b4a22", ink: "#241d15", inkRGB: [0.141, 0.114, 0.082], relief: ".77 0 0 0 .16  0 .70 0 0 .1  0 0 .57 0 .05  0 0 0 0 1" },
  silver: { stops: ["#e6e6e6", "#fafafa", "#dcdcdc", "#c4c4c3", "#a9a8a6"], edge: ["#ffffff", "#7b7a79"], brush: "#3b3a3a", ink: "#1f2123", inkRGB: [0.122, 0.129, 0.137], relief: ".76 0 0 0 .14  0 .76 0 0 .14  0 0 .76 0 .14  0 0 0 0 1" },
};

// Placeholder until there is a photo: the outline of Fatty's round face, the same drawing as the site icon.
const FACE = "M11.4 28.6C9.6 25.4 7.9 20.7 7.6 16.5 7.3 12.5 8.7 10.5 12 10.5c3.8 0 8.1 2.2 10.6 5C25.5 13.7 28.6 12.8 32 12.8s6.5.9 9.4 2.7c2.5-2.8 6.8-5 10.6-5 3.3 0 4.7 2 4.4 6-.3 4.2-2 8.9-3.8 12.1 3.5 4.6 4.9 9.8 3.5 14.7C53.7 52 44.2 56.8 32 56.8S10.3 52 7.9 43.3c-1.4-4.9 0-10.1 3.5-14.7z";

function outline(kind, t) {
  if (kind === "bone") return t.path;
  const c = t.circle;
  return `M${c.cx - c.r} ${c.cy}a${c.r} ${c.r} 0 1 0 ${c.r * 2} 0a${c.r} ${c.r} 0 1 0 ${-c.r * 2} 0Z`;
}

function holePath(h) {
  return `M${h.cx - h.r} ${h.cy}a${h.r} ${h.r} 0 1 0 ${h.r * 2} 0a${h.r} ${h.r} 0 1 0 ${-h.r * 2} 0Z`;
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
  const t = TEMPLATES[product.kind];
  const [vw, vh] = t.viewBox;
  const finish = design.options?.finish || "silver";
  const m = METAL[finish] || METAL.silver;
  const e = engravingFor(product, design);
  const shape = outline(product.kind, t);
  const hole = holePath(t.hole);
  const photo = getPhoto(design.photoId);
  const relief = design.options?.tier === "relief";
  let body = "";

  if (side === "front") {
    const p = t.front.portrait;
    if (photo) {
      const D = p.r * 2;
      const L = layout(photo, design.crop, D);
      body += `<g clip-path="url(#${id}c)"><image href="${esc(photo.url)}" x="${(p.cx - p.r + L.x).toFixed(2)}" y="${(p.cy - p.r + L.y).toFixed(2)}" width="${L.w.toFixed(2)}" height="${L.h.toFixed(2)}" preserveAspectRatio="none" ${color ? "" : `filter="url(#${id}${relief ? "r" : "k"})"`}/></g>`;
      body += `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="none" stroke="${m.ink}" stroke-opacity=".25" stroke-width="1"/>`;
    } else if (!design.textOnly) {
      body += `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="${m.ink}" fill-opacity=".07" stroke="${m.ink}" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="5 5"/>`;
      const k = (p.r * 1.12) / 50;
      body += `<g transform="translate(${p.cx} ${p.cy}) scale(${k.toFixed(3)}) translate(-32 -34)" fill="none" stroke="${m.ink}" stroke-opacity=".5" stroke-width="${(2.6 / k).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"><path d="${FACE}"/><path d="M32 18v7M26.5 19.5v5M37.5 19.5v5M30 42.5h4l-2 2.200zM32 44.700v3"/><circle cx="21.5" cy="35" r="4"/><circle cx="42.5" cy="35" r="4"/></g>`;
    }
    if (t.front.name) body += textEl(e.front.name, t.front.name, m.ink);
    if (safeArea) {
      body += `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}" fill="none" stroke="#0b6b4f" stroke-width="1.6" stroke-dasharray="4 4"/>`;
      if (t.front.name) body += safeRect(t.front.name);
    }
  } else {
    t.back.lines.forEach((ln, i) => {
      body += textEl(e.back.lines[i], ln, m.ink);
      if (safeArea) body += safeRect(ln);
    });
  }

  const g = m.stops;
  return `<svg class="piece ${cls}" viewBox="-6 -6 ${vw + 12} ${vh + 12}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="${id}m" x1=".3" y1="0" x2=".7" y2="1">
      <stop offset="0" stop-color="${g[0]}"/><stop offset=".22" stop-color="${g[1]}"/><stop offset=".52" stop-color="${g[2]}"/><stop offset=".78" stop-color="${g[3]}"/><stop offset="1" stop-color="${g[4]}"/>
    </linearGradient>
    <pattern id="${id}g" width="40" height="3.4" patternUnits="userSpaceOnUse" fill="none" stroke-width=".5"><path d="M0 .6h40M0 2.5h40" stroke="#fff" stroke-opacity=".13"/><path d="M0 1.6h40" stroke="${m.brush}" stroke-opacity=".06"/></pattern>
    <linearGradient id="${id}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.edge[0]}"/><stop offset="1" stop-color="${m.edge[1]}"/></linearGradient>
    <clipPath id="${id}c"><circle cx="${t.front.portrait.cx}" cy="${t.front.portrait.cy}" r="${t.front.portrait.r}"/></clipPath>
    <filter id="${id}k" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 ${m.inkRGB[0]} 0 0 0 0 ${m.inkRGB[1]} 0 0 0 0 ${m.inkRGB[2]} -.2126 -.7152 -.0722 0 1"/><feComponentTransfer><feFuncA type="gamma" amplitude="1.15" exponent="1.35" offset="-.04"/></feComponentTransfer></filter>
    <filter id="${id}r" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation=".8" result="b"/><feColorMatrix in="b" type="luminanceToAlpha" result="h"/><feDiffuseLighting in="h" surfaceScale="4" diffuseConstant="1.05" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="42"/></feDiffuseLighting><feColorMatrix in="l" type="matrix" values="${m.relief}"/></filter>
    <filter id="${id}s" x="-10%" y="-10%" width="130%" height="140%"><feDropShadow dx="2" dy="5" stdDeviation="5" flood-color="#2b1a1c" flood-opacity=".22"/></filter>
  </defs>
  <path d="${shape} ${hole}" fill-rule="evenodd" fill="url(#${id}m)" filter="url(#${id}s)"/>
  <path d="${shape} ${hole}" fill-rule="evenodd" fill="url(#${id}g)" stroke="url(#${id}e)" stroke-width="2.4"/>
  ${body}
</svg>`;
}

function safeRect(ln) {
  const h = ln.fontSize * 0.78;
  return `<rect x="${ln.x - ln.maxWidth / 2}" y="${ln.baseline - h}" width="${ln.maxWidth}" height="${h + 3}" fill="none" stroke="#0b6b4f" stroke-width="1.2" stroke-dasharray="4 4" rx="3"/>`;
}

export function describeSide(product, design, side) {
  const e = engravingFor(product, design);
  if (side === "front") {
    const parts = [design.photoId ? "your photo in the portrait area" : "an empty portrait area"];
    if (e.front.name) parts.push(`the name ${e.front.name}`);
    return `Layout preview, front: ${parts.join(" and ")}`;
  }
  const lines = e.back.lines.filter(Boolean);
  return `Layout preview, back: ${lines.length ? lines.join(", ") : "blank"}`;
}
