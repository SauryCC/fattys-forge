// What gets engraved where, per product. Pure functions shared by previews, bag and tests.
import { TEMPLATES } from "../config/templates.js";
import { normalizePhone, validateText } from "./validate.js";

/** The blank a design is engraved on. Relief has its own: a raised rim, and on the keychain a loop on top and the portrait up to the rim, so no name on the front. */
export function templateFor(product, options) {
  return TEMPLATES[product.tierKind?.[options?.tier] || product.kind];
}

export function emptyText() {
  return { name: "", namePlacement: "front", phone: "", line1: "", line2: "" };
}

/** Resolve the engraved content of a design: { front: { name }, back: { lines: [] } } */
export function engravingFor(product, design) {
  const t = design.text || emptyText();
  const name = (t.name || "").trim();
  if (product.kind === "bone") {
    const phone = normalizePhone(t.phone);
    const nameOnBack = name && t.namePlacement === "back";
    return {
      front: { name: nameOnBack ? "" : name },
      back: { lines: [phone.ok ? phone.formatted : (t.phone || "").trim(), nameOnBack ? name : (t.line2 || "").trim()] },
    };
  }
  if (product.kind === "disc") {
    return { front: { name: templateFor(product, design.options).front.name ? name : "" }, back: { lines: [(t.line1 || "").trim(), (t.line2 || "").trim()] } };
  }
  return { front: { name: "" }, back: { lines: [(t.line1 || "").trim(), (t.line2 || "").trim()] } };
}

/**
 * Validate every field of a design. Returns { ok, errors: {field: message}, notes: {field: message} }.
 * `photoRequired` is false only for a text-only tag (feature flag).
 */
export function validateDesign(product, design, { photoRequired = true } = {}) {
  const tpl = templateFor(product, design.options);
  const t = design.text || emptyText();
  const errors = {};
  const notes = {};

  if (photoRequired && !design.photoId) errors.photo = "Add a photo of your pet.";

  if (product.kind === "bone") {
    const nameLine = t.namePlacement === "back" ? tpl.back.lines[1] : tpl.front.name;
    const v = validateText(t.name, nameLine, { kind: "name", label: "The name" });
    if (v.error) {
      errors.name = v.error;
      if (t.namePlacement !== "back" && v.fit && !v.fit.fits) {
        const back = validateText(t.name, tpl.back.lines[1], { kind: "name", label: "The name" });
        if (!back.error) notes.name = "It fits on the back. Choose “Back” for the name to move it there.";
      }
    }
    const p = normalizePhone(t.phone);
    if (!p.ok) errors.phone = p.message;
    else {
      const fit = validateText(p.formatted, tpl.back.lines[0], { label: "The phone number" });
      if (fit.error) errors.phone = fit.error;
    }
    if (t.namePlacement !== "back") {
      const l2 = validateText(t.line2, tpl.back.lines[1], { label: "The second line" });
      if (l2.error) errors.line2 = l2.error;
    }
  } else {
    if (tpl.front.name) {
      const v = validateText(t.name, tpl.front.name, { kind: "name", label: "The name" });
      if (v.error) errors.name = v.error;
    }
    const l1 = validateText(t.line1, tpl.back.lines[0], { label: "Line 1" });
    if (l1.error) errors.line1 = l1.error;
    const l2 = validateText(t.line2, tpl.back.lines[1], { label: "Line 2" });
    if (l2.error) errors.line2 = l2.error;
  }
  return { ok: Object.keys(errors).length === 0, errors, notes };
}

/** Human-readable summary rows for bag and review. */
export function engravingSummary(product, design) {
  const e = engravingFor(product, design);
  const rows = [];
  const front = e.front.name ? `Portrait + “${e.front.name}”` : "Portrait";
  rows.push({ label: "Front", value: design.photoId ? front : e.front.name ? `“${e.front.name}”` : "—" });
  const back = e.back.lines.filter(Boolean);
  rows.push({ label: "Back", value: back.length ? back.map((l) => `“${l}”`).join(" / ") : "Blank" });
  return rows;
}
