export function money(cents, currency = "USD") {
  if (cents == null) return "";
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** "39 × 24 mm" stays on one line: no break between a number and its unit. */
export function measure(text) {
  return text.replace(/\d[\d.]*(?: × \d[\d.]*)* (?:mm|in)\b/g, (m) => m.replaceAll(" ", "\u00a0"));
}

/** A dot between two words stays with the word before it: no line starts with a dot. */
export const dots = (text) => text.replaceAll(" · ", "\u00a0· ");

export function uid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return "d-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function bytes(n) {
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
