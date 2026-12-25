// What gets engraved where, per product. Pure functions shared by previews, bag and tests.
import { TEMPLATES } from "../config/templates.js";
import { WHO } from "../config/store.js";
import { capitals, measure, normalizePhone, validateText } from "./validate.js";

/** The blank a design is engraved on. Relief has its own: a raised rim, and on the keychain a loop on top and the portrait up to the rim, so no name on the front.
    The tag with the owner and their pet on it is laid out differently again. */
export function templateFor(product, options) {
  return TEMPLATES[product.whoKind?.[options?.who] || product.tierKind?.[options?.tier] || product.kind];
}

/** Width by height of the window the photo is seen through. 1 for the round portraits. */
export function photoRatio(product, options) {
  const { photo } = templateFor(product, options).front;
  return photo ? photo.w / photo.h : 1;
}

export function emptyText() {
  return { name: "", namePlacement: "front", phone: "", line1: "", line2: "" };
}

/** The name goes on the back of a tag when the customer wants it there. Beside the two of them it always stands on the front. */
const nameOnBack = (product, design) => product.kind === "bone" && !templateFor(product, design.options).front.words && design.text?.namePlacement === "back";

/** The line of the blank that a field is engraved on. Nothing where the blank has no place for it. */
export function lineOf(product, design, key) {
  const { front, back } = templateFor(product, design.options);
  const [first, second] = back.lines;
  if (key === "name") return nameOnBack(product, design) ? second : front.words?.name || front.name;
  if (product.kind === "bone") return { line1: front.words?.small, phone: first, line2: second }[key];
  return { line1: first, line2: second }[key];
}
export const onFront = (product, design, key) => !templateFor(product, design.options).back.lines.includes(lineOf(product, design, key));

/** Resolve the engraved content of a design: { front: { name }, back: { lines: [] } }. On the tag with both of them the front also has `small`, the line
    under the name, and `always`, which every such tag says. */
export function engravingFor(product, design) {
  const t = design.text || emptyText();
  const said = (key) => (t[key] || "").trim();
  if (product.kind === "bone") {
    const { words } = templateFor(product, design.options).front;
    const phone = normalizePhone(t.phone), behind = nameOnBack(product, design);
    return {
      front: words ? { name: capitals(t.name), small: capitals(t.line1), always: words.always.map((l) => l.text).join(" ") } : { name: behind ? "" : said("name") },
      back: { lines: [phone.ok ? phone.formatted : said("phone"), said(behind ? "name" : "line2")] },
    };
  }
  return { front: { name: product.kind === "disc" && templateFor(product, design.options).front.name ? said("name") : "" }, back: { lines: [said("line1"), said("line2")] } };
}

/** The block beside the two of them, from top to bottom: [{ what, text, top, height, width }]. A line nobody typed is left out and the rest moves
    together; the paw only divides, so it goes when there is nothing above it. */
export function wordRows(words, { name, small }) {
  const typed = (what, text, line) => {
    const wide = measure(text, line, line.cap), much = Math.min(1, line.maxWidth / wide);
    return { what, text, height: line.cap * much, width: wide * much };
  };
  const above = [name && typed("name", name, words.name), small && typed("small", small, words.small)].filter(Boolean);
  const rows = [...above, ...(above.length ? [{ what: "paw", height: words.paw.cap, width: words.paw.width }] : []), ...words.always.map((l) => ({ what: "small", text: l.text, height: l.cap, width: l.width }))];
  let top = words.centre - (rows.reduce((sum, r) => sum + r.height, 0) + words.gap * (rows.length - 1)) / 2;
  return rows.map((r) => {
    const row = { ...r, top };
    top += r.height + words.gap;
    return row;
  });
}

/**
 * Validate every field of a design. Returns { ok, errors: {field: message}, notes: {field: message} }.
 * `photoRequired` is false only for a text-only tag (feature flag).
 */
export function validateDesign(product, design, { photoRequired = true } = {}) {
  const { front, back } = templateFor(product, design.options);
  const t = design.text || emptyText();
  const errors = {};
  const notes = {};
  const check = (key, label, kind) => {
    const line = lineOf(product, design, key);
    const v = line ? validateText(t[key], line, { kind, label }) : {};
    if (v.error) errors[key] = v.error;
    return v;
  };

  if (photoRequired && !design.photoId) errors.photo = front.words ? "Add a photo of you and your pet." : "Add a photo of your pet.";

  const name = check("name", "The name", "name");
  if (product.kind === "bone") {
    if (name.fit && !name.fit.fits && front.name && !nameOnBack(product, design)) {
      if (!validateText(t.name, back.lines[1], { kind: "name", label: "The name" }).error) notes.name = "It fits on the back. Choose “Back” for the name to move it there.";
    }
    if (name.fit && !name.fit.fits && front.words && !(t.line2 || "").trim() && !validateText(t.name, back.lines[1], { kind: "name" }).error) notes.name = "It fits on the back. Leave this empty and type it as the second line there.";
    check("line1", "The small line", "small");
    const p = normalizePhone(t.phone);
    if (!p.ok) errors.phone = p.message;
    else {
      const fit = validateText(p.formatted, back.lines[0], { label: "The phone number" });
      if (fit.error) errors.phone = fit.error;
    }
    if (!nameOnBack(product, design)) check("line2", "The second line");
  } else {
    check("line1", "Line 1");
    check("line2", "Line 2");
  }
  return { ok: Object.keys(errors).length === 0, errors, notes };
}

/** Human-readable summary rows for bag and review. */
export function engravingSummary(product, design) {
  const e = engravingFor(product, design);
  const words = [e.front.name, e.front.small, e.front.always].filter(Boolean).map((w) => `“${w}”`).join(", ");
  const shows = design.photoId ? (e.front.always ? WHO.duo.name : "Portrait") : "";
  const back = e.back.lines.filter(Boolean);
  return [
    { label: "Front", value: [shows, words].filter(Boolean).join(" + ") || "—" },
    { label: "Back", value: back.length ? back.map((l) => `“${l}”`).join(" / ") : "Blank" },
  ];
}
