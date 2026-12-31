// DEMO FIXTURE — the only place prices and stock are set.
// Used to test amount math in the prototype. Shown with "Demo prices · Checkout disabled".
// In production, prices and inventory come from Shopify (see docs/shopify-launch.md).
// Amounts are in cents (USD). price: null means "not set yet": shown, but not purchasable.

const RELIEF_GOLD_ONLY = "3D engraving comes in gold tone only.";

export const DEMO_FIXTURE = {
  currency: "USD",
  variants: [
    // Relief is $50, Line the lower-priced style at $20 (owner, 2026-12-25)
    { id: "demo-tag-line-silver", product: "portrait-id-tag", options: { tier: "line", who: "pet", finish: "silver" }, price: 2000, available: true },
    { id: "demo-tag-line-gold", product: "portrait-id-tag", options: { tier: "line", who: "pet", finish: "gold" }, price: 2000, available: true },
    { id: "demo-tag-relief-gold", product: "portrait-id-tag", options: { tier: "relief", who: "pet", finish: "gold" }, price: 5000, available: true },
    { id: "demo-tag-relief-silver", product: "portrait-id-tag", options: { tier: "relief", who: "pet", finish: "silver" }, price: null, available: false, unavailableReason: RELIEF_GOLD_ONLY },
    // The owner with their pet on the front: the same tag at the same price (owner, 2026-12-25). Nobody has decided whether it comes in Line too
    { id: "demo-tag-relief-gold-duo", product: "portrait-id-tag", options: { tier: "relief", who: "duo", finish: "gold" }, price: 5000, available: true },
    { id: "demo-tag-relief-silver-duo", product: "portrait-id-tag", options: { tier: "relief", who: "duo", finish: "silver" }, price: null, available: false, unavailableReason: RELIEF_GOLD_ONLY },

    { id: "demo-key-line-silver", product: "portrait-keychain", options: { tier: "line", finish: "silver", size: "35mm" }, price: 2000, available: true },
    { id: "demo-key-line-gold", product: "portrait-keychain", options: { tier: "line", finish: "gold", size: "35mm" }, price: 2000, available: true },
    // Three sizes at one price (owner, 2026-12-22)
    ...["25mm", "30mm", "35mm"].flatMap((size) => [
      { id: `demo-key-relief-gold-${size}`, product: "portrait-keychain", options: { tier: "relief", finish: "gold", size }, price: 5000, available: true },
      { id: `demo-key-relief-silver-${size}`, product: "portrait-keychain", options: { tier: "relief", finish: "silver", size }, price: null, available: false, unavailableReason: RELIEF_GOLD_ONLY },
    ]),

    // The necklace comes in Relief only, like the keychain (owner, 2026-12-25), so it is gold tone only. A length
    // that isn't sold is not on this list: nothing is shown that will only come later, in whatever words (owner, 2026-12-25).
    { id: "demo-neck-relief-gold-16in", product: "portrait-necklace", options: { tier: "relief", finish: "gold", chain: "16in" }, price: 5000, available: true },
    { id: "demo-neck-relief-gold-18in", product: "portrait-necklace", options: { tier: "relief", finish: "gold", chain: "18in" }, price: 5000, available: true },
  ],
};
