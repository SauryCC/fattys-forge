// Store configuration. Brand name, copy, images, specs, engraving lines, policies,
// production time and feature flags live here so they can be replaced in one place.
// Prices and inventory live in ./demo-fixture.js (demo only).

export const STORE = {
  brand: {
    name: "Fatty’s Forge", // chosen by the owner on 2026-12-22; no trademark or domain check done (docs/open-items.md)
    tagline: "Custom pet portraits, laser-engraved in metal",
    // The drawings (mascot, face beside the name, browser icon) come in with tools/brand_art.py. Without them the pages show the name in letters.
  },

  // Shown next to every price of these engraving styles. Decided by the owner on 2026-12-22 for Relief; Line is still open.
  // No country and no delivery time: neither has been decided.
  shipping: {
    freeTiers: ["relief"],
    freeLabel: "Free shipping",
  },

  // Prototype mode. When `demo` is false and no live catalog is connected, prices are hidden
  // and purchase actions stay disabled (see api/catalog.js).
  mode: {
    demo: true,
    checkoutEnabled: false,
    demoLabel: "Demo prices · Checkout disabled",
  },

  flags: {
    textOnlyTag: false, // "Name & number" tag with no photo. Off until a text-only SKU exists.
    matchingKeychainOffer: true,
    originalColorsToggle: true,
    cameraCaptureButton: true,
  },

  photo: {
    acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedLabel: "JPEG, PNG or WebP",
    maxBytes: 10 * 1024 * 1024,
    recommendedShortSide: 1000,
    minShortSide: 400,
  },

  // Characters the engraving font can render, per field type (Inter SemiBold subset).
  glyphs: {
    name: /^[A-Za-zÀ-ÖØ-öø-ÿ .'’\-]$/u,
    line: /^[A-Za-z0-9À-ÖØ-öø-ÿ .,'’\-&()#+!?:/@]$/u,
    phone: /^[0-9 ()+.\-]$/u,
  },

  // Policies not yet decided. Shown on the help page as "To be confirmed" — never invented.
  policies: {
    processingTime: null,
    shippingMethods: null,
    shippingRegions: null,
    changesWindow: null,
    returnsForCustomItems: null,
    photoRetention: null,
    contactEmail: null,
    materials: null,
    productionLocation: null,
  },

  sampleSpecNote: "Sample spec. Final size and materials are confirmed after sample testing.",
};

// Fatty, the owner’s cat. Two photos shoppers can try the flow with, plus the name and number on every sample engraving.
export const SAMPLE = {
  petName: "Fatty", // the owner's cat
  phone: "(206) 555-0148", // 555-01xx numbers are reserved for fictional use
  photo: {
    src: "assets/img/samples/fatty-sample.jpg",
    label: "Fatty, mouth open",
    credit: "Photo of Fatty.",
    thumb: "pair-photo", // the same photo as a small picture
    crop: { cx: 0.5, cy: 0.313, zoom: 1.53 }, // the framing of the finished keychain
  },
  cat: {
    src: "assets/img/samples/fatty-sample-2.jpg",
    label: "Fatty, taking a nap",
    credit: "Photo of Fatty.",
    thumb: "everyday-nap",
    crop: { cx: 0.44, cy: 0.42, zoom: 1.5 },
  },
};

// Gallery entries
//   img      name in config/images.js; {finish} becomes gold or silver
//   tier     only shown for this engraving tier        finish  only shown for this finish
//   concept  render or composite: labeled "Concept preview" (add a note with `chip`)
//   real     photo of a finished piece, with the label to show. Only for a tier the piece was really made in.
//   frame    "stage" = cut-out on the light stage; default fills the frame
//   focus    CSS object-position for pictures the frame crops
export const PRODUCTS = [
  {
    handle: "portrait-id-tag",
    kind: "bone",
    tierKind: { relief: "boneRelief" }, // the raised rim of Relief needs room, so the portrait and the name sit a little higher
    axes: ["tier", "finish"],
    defaults: { tier: "line", finish: "gold" },
    title: "Portrait ID Tag",
    navLabel: "Pet ID Tags",
    wearer: "For your pet",
    summary: "A bone-shaped tag with your pet’s portrait on the front and your phone number on the back.",
    includes: ["Engraved bone tag", "Small split ring for the collar’s metal ring"],
    notIncluded: "Collar not included.",
    size: { label: "Bone, about 39 × 24 mm (1.5 × 0.9 in)" },
    needsPhone: true,
    fields: {
      name: { label: "Pet’s name", hint: "Optional. Goes under the portrait.", template: "front.name" },
      phone: { label: "Phone number", hint: "Engraved large on the back.", template: "back.lines.0" },
      line2: { label: "Second line on the back", hint: "Optional, like a second number or “Microchipped”.", template: "back.lines.1" },
    },
    gallery: [
      { img: "tag-scene-relief", tier: "relief", concept: true, alt: "Bone tag in an aged gold tone with its split ring. Fatty’s portrait, the name and the rim stand up from the metal." },
      { img: "tag-relief-gold-front", tier: "relief", concept: true, frame: "stage", alt: "Front of the Relief tag: portrait, name and rim stand up from the metal" },
      { img: "tag-relief-gold-back", tier: "relief", concept: true, frame: "stage", alt: "Back of the Relief tag, engraved with the phone number (206) 555-0148" },
      { img: "relief-macro", tier: "relief", concept: true, chip: "keychain shown", alt: "Close-up of the Relief engraving on a round keychain: every tuft of fur stands up and catches the light" },
      { img: "tag-scene-{finish}", tier: "line", concept: true, alt: "{finishName} bone tag with its split ring, engraved with Fatty’s fine-line portrait and name" },
      { img: "tag-{finish}-front", tier: "line", concept: true, frame: "stage", alt: "Front of the tag, {finishName}: Fatty’s fine-line portrait with the name under it" },
      { img: "tag-{finish}-back", tier: "line", concept: true, frame: "stage", alt: "Back of the tag, {finishName}, engraved with the phone number (206) 555-0148" },
      { img: "collar-gold", tier: "line", finish: "gold", concept: true, chip: "collar not included", alt: "The gold-tone tag hanging from the metal ring of a cherry-red leather collar. Collar not included." },
      { img: "line-portrait", tier: "line", finish: "gold", concept: true, alt: "Close-up of Fatty’s fine-line portrait on gold tone" },
    ],
    confirmLabel: "I checked the spelling and the phone number.",
    seoTitle: "Custom Pet Portrait ID Tag",
  },
  {
    handle: "portrait-keychain",
    kind: "disc",
    tierKind: { relief: "medal" }, // Relief is made on its own blank: a loop on top, the portrait up to the rim
    axes: ["tier", "finish"],
    defaults: { tier: "relief", finish: "gold" }, // decided by the owner on 2026-12-22: the deep engraving is what the shop is about
    title: "Portrait Keychain",
    navLabel: "Keychains",
    wearer: "For you",
    summary: "A round disc with your pet’s portrait, on a large key ring you carry every day.",
    includes: ["Engraved round disc", "Connector ring", "Large key ring"],
    size: { label: "Round, about 32 mm (1.26 in)" },
    needsPhone: false,
    fields: {
      name: { label: "Name under the portrait", hint: "Optional.", template: "front.name" },
      line1: { label: "Back, line 1", hint: "Optional, like a name or a date.", template: "back.lines.0" },
      line2: { label: "Back, line 2", hint: "Optional short phrase.", template: "back.lines.1" },
    },
    gallery: [
      { img: "real-piece", tier: "relief", real: "Real piece · Relief", alt: "A finished gold-tone Relief keychain held in a hand. Fatty’s face with an open mouth is raised from the metal." },
      { img: "real-piece-close", tier: "relief", real: "Real piece · Relief", alt: "Close view of the same finished keychain: eyes, whiskers and fur stand up from the metal" },
      { img: "relief-keys", tier: "relief", concept: true, alt: "The Relief keychain on a large key ring beside a house key" },
      { img: "relief-low", tier: "relief", concept: true, alt: "The Relief keychain seen from just above the table: the face rises above the cut-away background, inside a raised rim" },
      { img: "relief-macro", tier: "relief", concept: true, alt: "Close-up of the Relief engraving: eyes, nose, whiskers and every tuft of fur catch the light" },
      { img: "disc-relief-gold-front", tier: "relief", concept: true, frame: "stage", alt: "Front of the Relief keychain, seen straight on, with the loop for the connector ring at the top" },
      { img: "disc-relief-gold-back", tier: "relief", concept: true, frame: "stage", alt: "Back of the Relief keychain, engraved with “Fatty” and “Home by six”" },
      { img: "keychain-{finish}", tier: "line", concept: true, alt: "{finishName} Line keychain on a large key ring beside a house key" },
      { img: "disc-{finish}-front", tier: "line", concept: true, frame: "stage", alt: "Front of the Line keychain, {finishName}: Fatty’s fine-line portrait with the name under it" },
      { img: "disc-{finish}-back", tier: "line", concept: true, frame: "stage", alt: "Back of the Line keychain, {finishName}, engraved with “Fatty” and “Home by six”" },
      { img: "macro-line", tier: "line", finish: "gold", concept: true, focus: "50% 55%", alt: "Close-up of the Line engraving: flat, dark fine lines on brushed gold tone" },
    ],
    confirmLabel: "I checked the spelling.",
    seoTitle: "Custom Pet Portrait Keychain",
  },
  {
    handle: "portrait-necklace",
    kind: "pendant",
    axes: ["tier", "finish", "chain"],
    defaults: { tier: "line", finish: "gold", chain: "18in" },
    title: "Portrait Necklace",
    navLabel: "Necklaces",
    wearer: "For you",
    summary: "A small round pendant with your pet’s portrait, on a fine metal chain.",
    includes: ["Engraved round pendant", "Fine metal chain in the length you choose"],
    size: { label: "Round pendant, about 19 mm (0.75 in)" },
    needsPhone: false,
    fields: {
      line1: { label: "Back, line 1", hint: "Optional, like a name.", template: "back.lines.0" },
      line2: { label: "Back, line 2", hint: "Optional, like a year.", template: "back.lines.1" },
    },
    gallery: [
      { img: "necklace-{finish}", concept: true, alt: "{finishName} pendant with Fatty’s fine-line portrait on a fine metal chain" },
      { img: "pendant-{finish}-front", concept: true, frame: "stage", alt: "Front of the pendant, {finishName}, engraved with Fatty’s portrait" },
      { img: "pendant-{finish}-back", concept: true, frame: "stage", alt: "Back of the pendant, {finishName}, engraved with “FATTY” and “BEST FRIEND”" },
    ],
    confirmLabel: "I checked the spelling and the chain length.",
    seoTitle: "Custom Pet Portrait Necklace",
  },
];

// Engraving tiers. Adding a tier = one entry here + its variants in the catalog (fixture now,
// Shopify later). The storefront, options and bag pick it up from config.
export const TIERS = {
  relief: {
    name: "Relief",
    title: "Deep relief engraving",
    description: "Your pet’s face, laser-engraved deep into the metal so it stands up in 3D, finished in an aged gold tone.",
  },
  line: {
    name: "Line",
    title: "Fine-line engraving",
    description: "Your photo redrawn as a fine-line portrait, laser-engraved flat into the metal in one dark tone.",
  },
};

// Option axes a product can use, in display order. Shopify allows 3 options per product and
// Etsy 2 variations per listing, so each tier becomes its own Shopify product / Etsy listing
// and the remaining axes stay within those limits (tests/unit/catalog.test.mjs checks this).
export const AXES = {
  tier: { label: "Engraving", style: "cards", values: () => TIERS },
  finish: { label: "Finish", style: "swatches", values: () => FINISHES },
  chain: { label: "Chain length", style: "chips", values: () => CHAIN_LENGTHS },
};

export const FINISHES = {
  silver: { name: "Silver tone", swatch: "linear-gradient(135deg,#fbf9f9,#d9d7d6 55%,#92908e)" },
  gold: { name: "Gold tone", swatch: "linear-gradient(135deg,#fbd49c,#eebd76 55%,#a47c3c)" },
};

export const CHAIN_LENGTHS = {
  "16in": { name: "16 in", detail: "Sits at the base of the neck" },
  "18in": { name: "18 in", detail: "Sits at the collarbone" },
  "20in": { name: "20 in", detail: "Sits just below the collarbone" },
};
