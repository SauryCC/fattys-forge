import { esc } from "./format.js";

const RAW = Symbol("raw");

export function raw(s) {
  return { [RAW]: true, s: String(s ?? "") };
}

function part(v) {
  if (v == null || v === false) return "";
  if (Array.isArray(v)) return v.map(part).join("");
  if (typeof v === "object" && v[RAW]) return v.s;
  return esc(v);
}

/** Tagged template: interpolations are escaped unless wrapped in raw() or produced by html``. */
export function html(strings, ...vals) {
  let out = "";
  strings.forEach((s, i) => {
    out += s + (i < vals.length ? part(vals[i]) : "");
  });
  return raw(out);
}

export function $(sel, root = document) {
  return root.querySelector(sel);
}

export function $$(sel, root = document) {
  return [...root.querySelectorAll(sel)];
}

export function render(el, tpl) {
  el.innerHTML = tpl && tpl[RAW] ? tpl.s : String(tpl ?? "");
}

export function announce(msg) {
  const el = document.getElementById("live");
  if (!el) return;
  el.textContent = "";
  requestAnimationFrame(() => (el.textContent = msg));
}

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
