// Field validation for engraving text and phone numbers. Pure functions (unit tested in Node).
import WIDTHS from "../config/engrave-widths.js";
import { TAG_LETTERS } from "../config/tag-widths.js";
import { STORE } from "../config/store.js";

const FALLBACK_EM = 0.62;

/** As the front of the owner-and-pet tag says it: in capitals, with the round bullet of a phone keyboard as the dot in the middle. */
export const capitals = (text) => (text || "").trim().replace(/\s+/g, " ").replaceAll("•", "·").toUpperCase();

/** Width of `text` in template units for a template line {fontSize, letterSpacing}. A line of the owner-and-pet tag {letters, cap, min} gets smaller
    when it is long: its width is the one at `height`, or as small as it may get. */
export function measure(text, line, height = line.min) {
  if (line.letters) return [...capitals(text)].reduce((sum, ch) => sum + (TAG_LETTERS[line.letters].widths[ch] ?? 1), 0) * height;
  const chars = [...(text || "")];
  if (!chars.length) return 0;
  const em = chars.reduce((sum, ch) => sum + (WIDTHS[ch] ?? FALLBACK_EM), 0);
  return em * line.fontSize + (line.letterSpacing || 0) * line.fontSize * (chars.length - 1);
}

/** Does the text fit on the line? Returns how many characters to remove if not. */
export function fitLine(text, line) {
  const width = measure(text, line);
  const fits = width <= line.maxWidth + 0.01;
  let removeChars = 0;
  if (!fits) {
    const chars = [...text];
    while (chars.length && measure(chars.join(""), line) > line.maxWidth + 0.01) {
      chars.pop();
      removeChars++;
    }
  }
  return { width, max: line.maxWidth, fits, removeChars, ratio: width / line.maxWidth };
}

/** Characters the engraving font can't render for this kind of field. Unique, in order. */
export function unsupportedGlyphs(text, kind = "line") {
  const rule = STORE.glyphs[kind] || STORE.glyphs.line;
  const bad = [];
  for (const ch of text || "") {
    if (!rule.test(ch) && !bad.includes(ch)) bad.push(ch);
  }
  return bad;
}

/**
 * US phone numbers: 10 digits, optional leading 1 or +1. Area code and exchange can't start with 0 or 1.
 * Returns { ok, digits, formatted, reason, message }.
 */
export function normalizePhone(raw) {
  const value = (raw || "").trim();
  if (!value) return { ok: false, reason: "empty", message: "Enter the phone number to engrave on the back." };
  if (/[^0-9 ()+.\-]/.test(value)) {
    return { ok: false, reason: "chars", message: "Use numbers only. Spaces, dashes, dots and parentheses are fine." };
  }
  if (value.includes("+") && !/^\+1[\s.\-]?\(?\d/.test(value)) {
    return { ok: false, reason: "country", message: "Only US numbers are supported. Start with +1 or leave the country code off." };
  }
  let digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (digits.length !== 10) {
    return {
      ok: false,
      reason: "length",
      message: `Enter a 10-digit US number, like ${"(206) 555-0148"}. You entered ${digits.length} digit${digits.length === 1 ? "" : "s"}.`,
    };
  }
  if (/^[01]/.test(digits)) return { ok: false, reason: "area", message: "US area codes don’t start with 0 or 1. Check the first digit." };
  if (/^\d{3}[01]/.test(digits)) return { ok: false, reason: "exchange", message: "The fourth digit can’t be 0 or 1 in a US number. Check the number." };
  const formatted = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  return { ok: true, digits, formatted };
}

function describeChars(chars) {
  return chars.map((c) => (c === " " ? "space" : `“${c}”`)).join(", ");
}

/**
 * Validate one text line against its template line.
 * kind: "name" | "line" | "small"
 */
export function validateText(value, line, { kind = "line", label = "This line", required = false } = {}) {
  const text = value ?? "";
  if (!text.trim()) {
    return required ? { error: `Enter ${label.toLowerCase()}.` } : {};
  }
  if (text !== text.trim()) {
    // leading/trailing spaces would shift centering; trimmed silently is fine because it changes nothing engraved
  }
  const bad = unsupportedGlyphs(text, kind);
  if (bad.length) {
    const allowed = kind === "name" ? "letters, spaces, hyphens (-), apostrophes (’) and periods" : "letters, numbers, spaces and common punctuation";
    return { error: `We can’t engrave ${describeChars(bad)} yet. Use ${allowed}.` };
  }
  const fit = fitLine(text.trim(), line);
  if (!fit.fits) {
    return {
      error: `${label} is too long to fit. Remove about ${fit.removeChars} character${fit.removeChars === 1 ? "" : "s"}.`,
      fit,
    };
  }
  return { fit };
}
