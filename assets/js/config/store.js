// Store configuration. Brand name, copy, images, specs, engraving lines, policies,
// production time and feature flags live here so they can be replaced in one place.
// Prices and inventory live in ./demo-fixture.js (demo only).

export const STORE = {
  brand: {
    name: "Morrow", // placeholder wordmark; no trademark or domain check done
    tagline: "Custom pet portrait engraving",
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
    shippingRegions: "United States (planned)",
    changesWindow: null,
    returnsForCustomItems: null,
    photoRetention: null,
    contactEmail: null,
    materials: null,
    productionLocation: null,
  },

  sampleSpecNote: "Sample spec. Final size and materials are confirmed after sample testing.",

  // Default engraving tier. Tiers themselves are listed in TIERS below.
  engraving: {
    tier: "line",
    description: "Fine-line portrait drawn from your photo, laser-engraved into the metal in one dark tone. Flat, not raised.",
  },
};

// The brand cat. Two photos shoppers can try the flow with, plus the name and number on every sample engraving.
export const SAMPLE = {
  petName: "Fatty", // the owner's cat
  phone: "(206) 555-0148", // 555-01xx numbers are reserved for fictional use
  photo: {
    src: "assets/img/samples/fatty-sample.jpg",
    label: "Fatty, head tilted",
    credit: "Photo of Fatty, our brand ambassador.",
    crop: { cx: 0.492, cy: 0.437, zoom: 1.22 },
  },
  cat: {
    src: "assets/img/samples/fatty-sample-2.jpg",
    label: "Fatty, facing front",
    credit: "Photo of Fatty, our brand ambassador.",
    crop: { cx: 0.497, cy: 0.39, zoom: 1.22 },
  },
};

// Gallery entries
//   img      name in config/images.js; {finish} becomes gold or silver
//   tier     only shown for this engraving tier        finish  only shown for this finish
//   concept  render or composite: labeled "Concept preview" (add a note with `chip`)
//   real     photo of a finished piece, with the label to show. Only for a tier the piece was really made in.
//   frame    "stage" = cut-out on the light stage, "night" = whole picture on studio black; default fills the frame
//   focus    CSS object-position for pictures the frame crops
export const PRODUCTS = [
  {
    handle: "portrait-id-tag",
    kind: "bone",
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
    hasNameFront: true,
    fields: {
      name: { label: "Pet’s name", hint: "Optional. Goes under the portrait.", template: "front.name" },
      phone: { label: "Phone number", hint: "Engraved large on the back.", template: "back.lines.0" },
      line2: { label: "Second line on the back", hint: "Optional, like a second number or “Microchipped”.", template: "back.lines.1" },
    },
    gallery: [
      { img: "tag-scene-{finish}", tier: "line", concept: true, alt: "{finishName} bone tag with its split ring, engraved with Fatty’s fine-line portrait and name, on dark stone" },
      { img: "tag-{finish}-front", tier: "line", concept: true, frame: "stage", alt: "Front of the tag, {finishName}: Fatty’s fine-line portrait with the name under it" },
      { img: "tag-scene-relief", tier: "relief", concept: true, alt: "Gold-tone bone tag with Fatty’s portrait raised in shallow 3D relief, on dark stone" },
      { img: "tag-relief-gold-front", tier: "relief", concept: true, frame: "stage", alt: "Front of the Relief tag: portrait, name and rim stand up from the metal" },
      { img: "tag-{finish}-back", concept: true, frame: "stage", alt: "Back of the tag, {finishName}, engraved with the phone number (206) 555-0148" },
      { img: "collar-gold", tier: "line", finish: "gold", concept: true, chip: "collar not included", alt: "The gold-tone tag hanging from the metal ring of a cherry-red leather collar. Collar not included." },
      { img: "fatty-wearing", tier: "line", finish: "gold", concept: true, chip: "collar not included", frame: "night", alt: "Fatty wearing a cherry-red collar with the gold-tone tag, shown at about real size. Collar not included." },
      { img: "fatty-engraving-square", tier: "line", finish: "gold", concept: true, focus: "50% 45%", alt: "Close-up of Fatty’s fine-line portrait on gold tone" },
      { img: "macro-relief", tier: "relief", concept: true, chip: "keychain shown", focus: "50% 40%", alt: "Close-up of the Relief engraving style on a round keychain: the fur is raised and catches the light" },
    ],
    confirmLabel: "I checked the spelling and the phone number.",
    seoTitle: "Custom Pet Portrait ID Tag",
  },
  {
    handle: "portrait-keychain",
    kind: "disc",
    axes: ["tier", "finish"],
    defaults: { tier: "line", finish: "gold" },
    title: "Portrait Keychain",
    navLabel: "Keychains",
    wearer: "For you",
    summary: "A round disc with your pet’s portrait, on a large key ring you carry every day.",
    includes: ["Engraved round disc", "Connector ring", "Large key ring"],
    size: { label: "Round, about 32 mm (1.25 in)" },
    needsPhone: false,
    hasNameFront: true,
    fields: {
      name: { label: "Name under the portrait", hint: "Optional.", template: "front.name" },
      line1: { label: "Back, line 1", hint: "Optional, like a name or a date.", template: "back.lines.0" },
      line2: { label: "Back, line 2", hint: "Optional short phrase.", template: "back.lines.1" },
    },
    gallery: [
      { img: "real-keychain", tier: "relief", real: "Real piece · Relief", focus: "50% 33%", alt: "A finished gold-tone Relief keychain held in a hand, with Fatty’s face raised from the metal" },
      { img: "real-keychain-close", tier: "relief", real: "Real piece · Relief", alt: "Close view of the same finished keychain: eyes, whiskers and fur stand up from the metal" },
      { img: "keychain-relief-gold", tier: "relief", concept: true, alt: "Gold-tone Relief keychain on a large key ring beside a house key" },
      { img: "macro-relief", tier: "relief", concept: true, focus: "50% 40%", alt: "Close-up of the Relief engraving: the fur is raised and catches the light" },
      { img: "disc-relief-gold-front", tier: "relief", concept: true, frame: "stage", alt: "Front of the round Relief piece, with the loop for the connector ring at the top" },
      { img: "disc-relief-gold-back", tier: "relief", concept: true, frame: "stage", alt: "Back of the round Relief piece engraved with “Fatty” and “Home by six”" },
      { img: "keychain-{finish}", tier: "line", concept: true, alt: "{finishName} Line keychain on a large key ring beside a house key" },
      { img: "disc-{finish}-front", tier: "line", concept: true, frame: "stage", alt: "Front of the round disc, {finishName}: Fatty’s fine-line portrait with the name under it" },
      { img: "disc-{finish}-back", tier: "line", concept: true, frame: "stage", alt: "Back of the round disc, {finishName}, engraved with “Fatty” and “Home by six”" },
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
    hasNameFront: false,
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
  line: {
    name: "Line",
    title: "Fine-line engraving",
    description: "Your photo redrawn as a fine-line portrait, laser-engraved flat into the metal in one dark tone.",
  },
  relief: {
    name: "Relief",
    title: "3D relief engraving",
    description: "Your pet carved into the metal in shallow 3D relief, so fur and features catch the light. Gold tone only.",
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
  silver: { name: "Silver tone", swatch: "linear-gradient(135deg,#f6f6f6,#d2d2d1 55%,#a3a2a0)" },
  gold: { name: "Gold tone", swatch: "linear-gradient(135deg,#f4e5d2,#dcc3a1 55%,#ae8a57)" },
};

export const CHAIN_LENGTHS = {
  "16in": { name: "16 in", detail: "Sits at the base of the neck" },
  "18in": { name: "18 in", detail: "Sits at the collarbone" },
  "20in": { name: "20 in", detail: "Sits just below the collarbone" },
};
