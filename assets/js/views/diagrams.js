// Original vector diagrams. Labels are HTML text, not text baked into images.
import { html, raw } from "../lib/dom.js";
import { TEMPLATES } from "../config/templates.js";

export function attachDiagram() {
  const bone = TEMPLATES.bone.path;
  const step = (n, art, text) => html`<li class="attach-step"><div class="attach-art" aria-hidden="true">${art}</div><p><span class="step-n">${n}</span>${text}</p></li>`;
  const tagSmall = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${bone} M190 64a10 10 0 1 0 20 0a10 10 0 1 0-20 0Z" fill-rule="evenodd" fill="#dfc8ab" stroke="#8a683b" stroke-width="5"/></g>`;
  const ring = (cx, cy, r, open = false) =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#7c8287" stroke-width="4"/><circle cx="${cx + 2}" cy="${cy + 1}" r="${r - 3}" fill="none" stroke="#b9bec2" stroke-width="2" ${open ? 'stroke-dasharray="30 8"' : ""}/>`;
  const collar = `<path d="M6 24c40 18 108 18 148 0v22c-40 18-108 18-148 0z" fill="#a3222e"/><path d="M60 52c0 18 40 18 40 0" fill="none" stroke="#6f767b" stroke-width="5" stroke-linecap="round"/>`;
  return html`<ol class="attach-steps">
    ${step(1, html`<svg viewBox="0 0 160 120">${raw(tagSmall(30, 50, 0.25))}${raw(ring(80, 36, 20, true))}</svg>`, "Slide the split ring through the hole in the tag.")}
    ${step(2, html`<svg viewBox="0 0 160 120">${raw(collar)}${raw(ring(80, 78, 16, true))}${raw(tagSmall(31, 86, 0.245))}</svg>`, "Wind the ring onto the metal ring of the collar.")}
    ${step(3, html`<svg viewBox="0 0 160 120">${raw(collar)}${raw(ring(80, 72, 14))}${raw(tagSmall(30, 76, 0.25))}<path d="m120 96 8 8 16-18" fill="none" stroke="#1f5b3f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`, "Check that the ring is fully closed and the tag hangs freely.")}
  </ol>`;
}


/** Life-size-ish ruler drawing of a piece with mm dimensions. */
export function sizeDiagram(product) {
  const t = TEMPLATES[product.kind];
  const [vw, vh] = t.viewBox;
  const mm = t.approxMm;
  const shape = product.kind === "bone" ? `<path d="${t.path}" fill="#eadfd2" stroke="#6b5357" stroke-width="2.5"/>` : `<circle cx="${t.circle.cx}" cy="${t.circle.cy}" r="${t.circle.r}" fill="#eadfd2" stroke="#6b5357" stroke-width="2.5"/>`;
  const hole = `<circle cx="${t.hole.cx}" cy="${t.hole.cy}" r="${t.hole.r}" fill="#fff" stroke="#6b5357" stroke-width="2"/>`;
  const x0 = product.kind === "bone" ? 5 : t.circle.cx - t.circle.r;
  const x1 = product.kind === "bone" ? 395 : t.circle.cx + t.circle.r;
  const y0 = product.kind === "bone" ? 20 : t.circle.cy - t.circle.r;
  const y1 = product.kind === "bone" ? 260 : t.circle.cy + t.circle.r;
  const svg = `<svg viewBox="-40 -40 ${vw + 110} ${vh + 90}" role="img" aria-label="Size drawing: about ${mm[0]} by ${mm[1]} millimeters">
    ${shape}${hole}
    <path d="M${x0} ${y1 + 24}H${x1}M${x0} ${y1 + 14}v20M${x1} ${y1 + 14}v20" stroke="#2b1a1c" stroke-width="2.5"/>
    <path d="M${x1 + 24} ${y0}V${y1}M${x1 + 14} ${y0}h20M${x1 + 14} ${y1}h20" stroke="#2b1a1c" stroke-width="2.5"/>
  </svg>`;
  return html`<figure class="size-diagram">${raw(svg)}<figcaption><span>Width about ${mm[0]} mm (${(mm[0] / 25.4).toFixed(2)} in)</span><span>Height about ${mm[1]} mm (${(mm[1] / 25.4).toFixed(2)} in)</span></figcaption></figure>`;
}

export function chainDiagram(selected) {
  const y = { "16in": 70, "18in": 98, "20in": 126 };
  const lines = Object.entries(y)
    .map(([k, yy]) => {
      const on = k === selected;
      return `<path d="M58 ${yy - 52}C80 ${yy + 6} 160 ${yy + 6} 182 ${yy - 52}" fill="none" stroke="${on ? "#a3222e" : "#b59ea0"}" stroke-width="${on ? 3.5 : 2}" ${on ? "" : 'stroke-dasharray="5 5"'}/><circle cx="120" cy="${yy + 8}" r="${on ? 7 : 5}" fill="${on ? "#c3a06e" : "#dcc9c9"}" stroke="${on ? "#a3222e" : "#b59ea0"}" stroke-width="2"/>`;
    })
    .join("");
  const svg = `<svg viewBox="0 0 240 170" aria-hidden="true">
    <path d="M78 0c-4 30-8 46-30 58C24 70 6 86 0 120M162 0c4 30 8 46 30 58 24 12 42 28 48 62" fill="none" stroke="#6b5357" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M40 72c26 10 52 12 70 8M200 72c-26 10-52 12-70 8" fill="none" stroke="#b59ea0" stroke-width="2" stroke-linecap="round"/>
    ${lines}
  </svg>`;
  return html`<figure class="chain-diagram">${raw(svg)}<figcaption>
    <ul>
      <li${selected === "16in" ? html` class="on"` : ""}>16 in: base of the neck</li>
      <li${selected === "18in" ? html` class="on"` : ""}>18 in: at the collarbone</li>
      <li${selected === "20in" ? html` class="on"` : ""}>20 in: just below the collarbone</li>
      <li class="muted">Lengths are sample specs until confirmed.</li>
    </ul>
    <p class="small muted">Where a chain sits depends on your build. Measure a necklace you already wear if you can.</p>
  </figcaption></figure>`;
}
