// DEMO FIXTURE — the only place prices and stock are set.
// Used to test amount math in the prototype. Shown with "Demo prices · Checkout disabled".
// In production, prices and inventory come from Shopify (see docs/shopify-launch.md).
// Amounts are in cents (USD). price: null means "not set yet": shown, but not purchasable.

import { STORE } from "./store.js";

const RELIEF_GOLD_ONLY = "Relief comes in gold tone only.";

export const DEMO_FIXTURE = {
  currency: "USD",
  variants: [
    { id: "demo-tag-line-silver", product: "portrait-id-tag", options: { tier: "line", finish: "silver" }, price: 3400, available: true },
    { id: "demo-tag-line-gold", product: "portrait-id-tag", options: { tier: "line", finish: "gold" }, price: 3400, available: true },
    { id: "demo-tag-relief-gold", product: "portrait-id-tag", options: { tier: "relief", finish: "gold" }, price: 5000, available: true },
    { id: "demo-tag-relief-silver", product: "portrait-id-tag", options: { tier: "relief", finish: "silver" }, price: null, available: false, unavailableReason: RELIEF_GOLD_ONLY },

    { id: "demo-key-line-silver", product: "portrait-keychain", options: { tier: "line", finish: "silver", size: "35mm" }, price: 3200, available: true },
    { id: "demo-key-line-gold", product: "portrait-keychain", options: { tier: "line", finish: "gold", size: "35mm" }, price: 3200, available: true },
    // Three sizes at one price (owner, 2026-12-22)
    ...["25mm", "30mm", "35mm"].flatMap((size) => [
      { id: `demo-key-relief-gold-${size}`, product: "portrait-keychain", options: { tier: "relief", finish: "gold", size }, price: 5000, available: true },
      { id: `demo-key-relief-silver-${size}`, product: "portrait-keychain", options: { tier: "relief", finish: "silver", size }, price: null, available: false, unavailableReason: RELIEF_GOLD_ONLY },
    ]),

    { id: "demo-neck-line-silver-16", product: "portrait-necklace", options: { tier: "line", finish: "silver", chain: "16in" }, price: 4600, available: true },
    { id: "demo-neck-line-silver-18", product: "portrait-necklace", options: { tier: "line", finish: "silver", chain: "18in" }, price: 4600, available: true },
    { id: "demo-neck-line-silver-20", product: "portrait-necklace", options: { tier: "line", finish: "silver", chain: "20in" }, price: 4600, available: true },
    { id: "demo-neck-line-gold-16", product: "portrait-necklace", options: { tier: "line", finish: "gold", chain: "16in" }, price: 4600, available: true },
    { id: "demo-neck-line-gold-18", product: "portrait-necklace", options: { tier: "line", finish: "gold", chain: "18in" }, price: 4600, available: true },
    // Demonstrates a combination that does not exist: no 20 in chain in gold tone.
    { id: "demo-neck-line-gold-20", product: "portrait-necklace", options: { tier: "line", finish: "gold", chain: "20in" }, price: 4600, available: false, unavailableReason: "Not offered in gold tone yet." },

    ...(STORE.flags.reliefNecklace
      ? ["16in", "18in", "20in"].flatMap((chain) => [
          { id: `demo-neck-relief-gold-${chain}`, product: "portrait-necklace", options: { tier: "relief", finish: "gold", chain }, price: 5000, available: chain !== "20in", ...(chain === "20in" && { unavailableReason: "Not offered in gold tone yet." }) },
          { id: `demo-neck-relief-silver-${chain}`, product: "portrait-necklace", options: { tier: "relief", finish: "silver", chain }, price: null, available: false, unavailableReason: RELIEF_GOLD_ONLY },
        ])
      : []),
  ],
  maxQuantityPerLine: 10,
};
