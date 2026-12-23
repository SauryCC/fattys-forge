// Original vector diagrams. Labels are HTML text, not text baked into images. Their colours are the .dg-* classes in app.css.
import { html, raw } from "../lib/dom.js";
import { TEMPLATES } from "../config/templates.js";
import { sizeOf } from "../api/catalog.js";
import { templateFor } from "../lib/engraving.js";
import { measure } from "../lib/format.js";
import { outline, hole } from "../lib/shapes.js";

/** How the tag goes on a collar. The split ring really passes through the hole and the collar's ring: in front on one side, behind on the other. */
export function attachDiagram() {
  const step = (n, art, text) => html`<li class="attach-step"><div class="attach-art" aria-hidden="true"><svg viewBox="0 0 160 120">${raw(art)}</svg></div><p><span class="step-n">${n}</span>${text}</p></li>`;
  const { path, hole: h } = TEMPLATES.bone;
  const wire = (d) => `<path d="${d}" class="dg-steel" stroke-width="4.5"/><path d="${d}" class="dg-steel-light" stroke-width="1.4"/>`;
  /** A tag of size s hanging on a ring of radius r. (x, y) is the middle of its hole, which is drawn a little larger than on the piece. */
  const onRing = (x, y, r, s) =>
    wire(`M${x - r} ${y - r}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`) +
    `<g transform="translate(${(x - h.cx * s).toFixed(2)} ${(y - h.cy * s).toFixed(2)}) scale(${s})"><path d="${path} ${hole({ hole: { ...h, r: 16 } })}" fill-rule="evenodd" class="dg-gold" stroke-width="${(1.3 / s).toFixed(1)}"/></g>` +
    wire(`M${x} ${y}A${r} ${r} 0 0 1 ${x - r} ${y - r}`);
  const collar = `<path d="M65 34c0 30 30 30 30 0" class="dg-steel" stroke-width="4.5"/><path d="M6 8c40 18 108 18 148 0v21c-40 18-108 18-148 0z" class="dg-collar"/>`;
  const worn = collar + onRing(80, 80, 15, 0.15) + '<path d="M80 56.5C87.5 56.5 95 49 95 40" class="dg-steel" stroke-width="4.5"/>';
  return html`<ol class="attach-steps">
    ${step(1, onRing(80, 57, 18, 0.24), "Slide the split ring through the hole in the tag.")}
    ${step(2, `${worn}<path d="M100 46a27 27 0 0 1 7 18M101.5 59.5l5.5 5 4.5-6" class="dg-accent" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`, "Wind the ring onto the metal ring of the collar.")}
    ${step(3, `${worn}<path d="m118 92 8 8 16-18" class="dg-ok" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`, "Check that the ring is fully closed and the tag hangs freely.")}
  </ol>`;
}

/** Drawing of a piece with its size in mm. On a piece with a loop the numbers are for the disc. */
export function sizeDiagram(product, options) {
  const t = templateFor(product, options);
  const [vw, vh] = t.viewBox;
  const size = sizeOf(product, options);
  const [w, h] = size.mm ? [size.mm, size.mm] : t.approxMm;
  const c = t.circle;
  const [x0, x1, y0, y1] = c ? [c.cx - c.r, c.cx + c.r, c.cy - c.r, c.cy + c.r] : [5, 395, 20, 260];
  const inch = (mm) => `${mm} mm (${(mm / 25.4).toFixed(2)} in)`;
  const svg = `<svg viewBox="-40 -40 ${vw + 110} ${vh + 90}" role="img" aria-label="Size drawing: about ${w} by ${h} millimeters">
    <path d="${outline(t)} ${hole(t)}" fill-rule="evenodd" class="dg-blank" stroke-width="2.5"/>
    <path d="M${x0} ${y1 + 24}H${x1}M${x0} ${y1 + 14}v20M${x1} ${y1 + 14}v20" class="dg-ink" stroke-width="2.5"/>
    <path d="M${x1 + 24} ${y0}V${y1}M${x1 + 14} ${y0}h20M${x1 + 14} ${y1}h20" class="dg-ink" stroke-width="2.5"/>
  </svg>`;
  return html`<figure class="size-diagram">${raw(svg)}<figcaption>${c ? html`<span>About ${size.mm ? measure(size.label.replace(/^.*about /, "")) : inch(w)} across${t.tab ? ", plus the loop" : ""}</span>` : html`<span>Width about ${inch(w)}</span><span>Height about ${inch(h)}</span>`}</figcaption></figure>`;
}

export function chainDiagram(selected) {
  const y = { "16in": 70, "18in": 98, "20in": 126 };
  const lines = Object.entries(y)
    .map(([k, yy]) => {
      const on = k === selected;
      return `<path d="M58 ${yy - 52}C80 ${yy + 6} 160 ${yy + 6} 182 ${yy - 52}" class="${on ? "dg-accent" : "dg-soft"}" stroke-width="${on ? 3.5 : 2}" ${on ? "" : 'stroke-dasharray="5 5"'}/><circle cx="120" cy="${yy + 8}" r="${on ? 7 : 5}" class="${on ? "dg-accent dg-dot" : "dg-soft dg-dot-off"}" stroke-width="2"/>`;
    })
    .join("");
  const svg = `<svg viewBox="0 0 240 170" aria-hidden="true">
    <path d="M78 0c-4 30-8 46-30 58C24 70 6 86 0 120M162 0c4 30 8 46 30 58 24 12 42 28 48 62" class="dg-mid" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M40 72c26 10 52 12 70 8M200 72c-26 10-52 12-70 8" class="dg-soft" stroke-width="2" stroke-linecap="round"/>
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
