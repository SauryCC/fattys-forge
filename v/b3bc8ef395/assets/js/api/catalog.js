// Catalog interface. The prototype reads products from config + the demo fixture.
// A Shopify adapter would implement the same functions with Storefront API / Liquid JSON
// (see docs/shopify-migration.md). Views never read the fixture directly.
import { PRODUCTS, STORE, AXES, SIZES } from "../config/store.js";
import { DEMO_FIXTURE } from "../config/demo-fixture.js";

function source() {
  // When demo mode is off and no live catalog is wired, expose no prices and block purchase.
  return STORE.mode.demo ? DEMO_FIXTURE : { currency: "USD", variants: [], maxQuantityPerLine: 10 };
}

export function listProducts() {
  return PRODUCTS.map((p) => getProduct(p.handle));
}

export function getProduct(handle) {
  const base = PRODUCTS.find((p) => p.handle === handle);
  if (!base) return null;
  const variants = source().variants.filter((v) => v.product === handle);
  const prices = variants.filter((v) => v.available && v.price != null).map((v) => v.price);
  const optionValues = {};
  for (const key of base.axes || []) {
    const defs = AXES[key].values();
    const used = new Set(variants.map((v) => v.options[key]).filter(Boolean));
    optionValues[key] = Object.keys(defs).filter((id) => used.has(id)).map((id) => ({ id, ...defs[id] }));
  }
  return {
    ...base,
    variants,
    priceFrom: prices.length ? Math.min(...prices) : null,
    priceVaries: new Set(prices).size > 1,
    purchasable: STORE.mode.demo && variants.some((v) => v.available),
    optionValues,
    currency: source().currency,
  };
}

/** Lowest price of one engraving style, or null when none is set. */
export function tierPrice(product, tier) {
  const prices = product.variants.filter((v) => v.options.tier === tier && v.available && v.price != null).map((v) => v.price);
  return prices.length ? Math.min(...prices) : null;
}

/** What to write next to the price of an engraving style: "Free shipping", or nothing. */
export function shippingNote(tier) {
  return STORE.shipping.freeTiers.includes(tier) ? STORE.shipping.freeLabel : "";
}

export function findVariant(product, options) {
  return product.variants.find((v) => Object.entries(v.options).every(([k, val]) => options[k] === val)) || null;
}

/** Options with every choice of the product filled in. A design saved before a choice existed (the size) gets the default. */
export function completeOptions(product, options) {
  const missing = (product.axes || []).filter((k) => options[k] == null && product.defaults?.[k] != null);
  return missing.length ? { ...options, ...Object.fromEntries(missing.map((k) => [k, product.defaults[k]])) } : options;
}

/** The size of the piece with these options: { label, mm }. `mm` is only there where the size depends on a choice. */
export function sizeOf(product, options = {}) {
  const chosen = SIZES[completeOptions(product, options).size];
  if (chosen) return { label: product.size.label.replace("{size}", chosen.name), mm: chosen.mm, name: chosen.name };
  return product.size[options.tier] || product.size;
}

/** The values of an option that exist for the selected engraving style. */
export const valuesFor = (product, options, key) =>
  (product.optionValues[key] || []).filter((v) => key === "tier" || product.variants.some((x) => x.options.tier === options.tier && x.options[key] === v.id));

/** Human-readable option summary, e.g. "Line · Gold tone · 18 in chain". */
export function optionSummary(product, options) {
  return (product.axes || [])
    .map((key) => {
      const v = product.optionValues[key]?.find((o) => o.id === options[key]);
      if (!v) return null;
      return key === "chain" ? `${v.name} chain` : v.name;
    })
    .filter(Boolean)
    .join(" · ");
}

/** Is this option value possible given the other current selections? */
export function optionState(product, options, key, value) {
  let v = findVariant(product, { ...options, [key]: value });
  // Switching tier may land on a combination that doesn't exist; judge the tier by any of its variants.
  if (!v) v = product.variants.find((x) => x.options[key] === value && x.available) || product.variants.find((x) => x.options[key] === value);
  if (!v) return { exists: false, available: false, reason: "Not offered." };
  return { exists: true, available: v.available, reason: v.unavailableReason || "" };
}

/** After one option changes, keep the others valid: the available combination that keeps most of them. */
export function reconcile(product, options, changedKey) {
  if (findVariant(product, options)?.available) return options;
  const keep = product.variants.filter((v) => v.available && v.options[changedKey] === options[changedKey]);
  const kept = (v) => Object.entries(v.options).filter(([k, val]) => options[k] === val).length;
  const best = keep.reduce((a, v) => (!a || kept(v) > kept(a) ? v : a), null);
  return best ? { ...best.options } : options;
}

export function defaultOptions(product) {
  const preferred = product.defaults && findVariant(product, product.defaults);
  if (preferred?.available) return { ...preferred.options };
  const first = product.variants.find((v) => v.available) || product.variants[0];
  return first ? { ...first.options } : {};
}

export function maxQuantity() {
  return source().maxQuantityPerLine;
}
