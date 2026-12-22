// Analytics hooks without personal data. No third-party tracker is loaded in the prototype.
// Events go to an in-memory log (window.__morrowEvents) and a DOM event, so a real
// analytics adapter can subscribe later. Parameters outside the allowlist are dropped,
// which keeps names, phone numbers, photos, file names and URLs out of analytics.

export const EVENTS = ["view_item", "start_customization", "photo_added", "review_design", "add_to_cart", "add_matching_item", "remove_from_cart", "review_demo_order"];
const PARAMS = ["product_handle", "variant_id", "step", "quantity", "value_cents", "source", "line_count", "finish"];

export const eventLog = [];

export function track(name, params = {}) {
  if (!EVENTS.includes(name)) return null;
  const clean = {};
  for (const k of PARAMS) {
    const v = params[k];
    if (v === undefined || v === null) continue;
    if (typeof v === "number" || (typeof v === "string" && /^[a-z0-9_\-]{1,40}$/i.test(v))) clean[k] = v;
  }
  const entry = { event: name, ...clean };
  eventLog.push(entry);
  if (typeof window !== "undefined") {
    window.__morrowEvents = eventLog;
    window.dispatchEvent(new CustomEvent("morrow:track", { detail: entry }));
  }
  return entry;
}
