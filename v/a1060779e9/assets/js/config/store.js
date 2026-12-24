// Store configuration. Brand name, copy, images, specs, engraving lines, policies,
// production time and feature flags live here so they can be replaced in one place.
// Prices and inventory live in ./demo-fixture.js (demo only).

export const STORE = {
  brand: {
    name: "Fatty Forge", // the owner's choice of 2026-12-23, as in the logo; no trademark or domain check done (docs/open-items.md)
    tagline: "Custom pet portraits, laser-engraved in metal",
    // The drawings (mascot, face beside the name, browser icon) come in with tools/brand_art.py. Without them the pages show the name in letters.
  },

  // Shown next to every price of these engraving styles. Decided by the owner on 2026-12-22 for Relief; Line is still open.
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
    originalColorsToggle: true,
    cameraCaptureButton: true,
    // The Relief necklace (25 mm, $50, free shipping). Everything for it is ready, but the owner wants one piece engraved as a test first.
    // true = the necklace page opens on Relief with Line second, and the build adds its pictures from prepared/relief-necklace/.
    reliefNecklace: false,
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

  // What the owner has promised (2026-12-22). Every page takes the sentences from here, word for word.
  // `cancel` never stands alone: `mistake` and `damaged` belong beside it, or it reads as if faulty pieces were excluded.
  promises: {
    artwork: "You approve the artwork before we engrave it.",
    timing: "Ships within 7 days of your artwork approval. Estimated delivery within 14 days.", // both count from the approval
    mistake: "If we engrave it wrong, we remake it free.",
    damaged: "If it arrives damaged, we remake it free.",
    cancel: "You can cancel any time before engraving starts. Once engraving starts, custom pieces can’t be refunded.",
    // What the shop stands for (2026-12-23): every piece is the only one. The bag holds buyers to it: see photoTaken in api/cart.js.
    onePiece: "Each photo makes one piece.",
    deletion: "Once your piece reaches you, we delete your photo and its artwork.", // not earlier: a wrong or damaged piece is remade from them
    region: "United States only",
    base: "US-based", // the business. Where the blanks are made is not known: see productionLocation
  },

  // null = not decided. Shown on the help page as "To be confirmed" — never invented.
  policies: {
    shippingMethods: null,
    photoRetention: "Until your piece reaches you. Then we delete the photo and its artwork.",
    contactEmail: null,
    materials: "Engraved pieces: brass alloy",
    chainMaterial: null,
    silverTone: null,
    productionLocation: null,
  },

  sampleSpecNote: "Sample spec. Final size is confirmed after sample testing.",
};

// Fatty, the owner’s cat. One photo shoppers can try the flow with, with the drawing that was made from it, plus the name and number on every sample engraving.
export const SAMPLE = {
  petName: "Fatty", // the owner's cat
  phone: "(206) 555-0148", // 555-01xx numbers are reserved for fictional use
  photo: {
    src: "v/bc3e80608d/assets/img/samples/fatty-sample.jpg",
    art: "v/bc3e80608d/assets/img/samples/fatty-sample-artwork.webp", // the owner's drawing in the same frame (scripts/sample_artwork.py): the previews engrave this
    label: "Fatty, mouth open",
    credit: "Photo of Fatty.",
    thumb: "pair-photo", // the same photo as a small picture
    crop: { cx: 0.5, cy: 0.319, zoom: 1.57 }, // the framing of the finished keychain, just inside the edge of the drawing
  },
};

// Gallery entries
//   img      name in config/images.js; {finish} becomes gold or silver
//   tier     only shown for this engraving tier        finish  only shown for this finish
//   concept  render or composite: labeled "Concept preview" (add a note with `chip`)
//   real     photo of a finished piece, with the label to show. Only for a tier the piece was really made in.
//   soon     true for a piece that can't be ordered yet: says so in words beside "Concept preview" (SOON). The alt text has to say it too.
//   frame    "stage" = cut-out on the light stage; "wide" = a 4:3 frame, for a piece that runs out of two edges; default fills the frame
//   focus    CSS object-position for pictures the frame crops
//   zoom     for a cut-out: shown whole, then this much larger around this point (an edge the piece runs out of stays on the frame's edge)
//   canvas   name of a 3D view to turn by hand (views/view3d.js). `img` is the picture that stands there until the view has loaded, and
//            stays when it can't be shown; `alt` describes both.
export const SOON = "Coming soon. Owner-and-pet portraits can’t be ordered yet.";
export const PRODUCTS = [
  {
    handle: "portrait-id-tag",
    kind: "bone",
    tierKind: { relief: "boneRelief" }, // the raised rim of Relief needs room, so the portrait and the name sit a little higher
    axes: ["tier", "finish"],
    defaults: { tier: "relief", finish: "gold" }, // decided by the owner on 2026-12-22, like the keychain
    title: "Portrait ID Tag",
    headline: "Pet Portrait ID Tag", // on the product page; the shorter title stays in the bag
    lede: { relief: "Their face on the front. Your number on the back. One bone-shaped tag, laser-engraved from your photo.", line: "Their face on the front. Your number on the back. One bone-shaped tag, laser-engraved from your photo." },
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
      { img: "tag-relief-gold-front", tier: "relief", concept: true, frame: "stage", alt: "Front of the Relief tag: Fatty with a tilted head, the name and the rim stand up from the metal" },
      { img: "tag-duo-relief-gold-front", tier: "relief", concept: true, soon: true, frame: "stage", alt: "Coming soon, can’t be ordered yet: render of a Relief tag with an owner holding their cat, and the name Fatty" },
      { img: "tag-relief-gold-back", tier: "relief", concept: true, frame: "stage", alt: "Render of the back of the Relief pet ID tag, engraved with the sample number (206) 555-0148" },
      { img: "relief-macro", tier: "relief", concept: true, chip: "keychain shown", alt: "Close-up render of the Relief engraving, with strokes of fur around the eyes and nose" },
      { img: "tag-scene-relief", zoom: [1.24, "50% 50%"], tier: "relief", concept: true, alt: "Render of a bone-shaped Relief pet ID tag with the raised portrait of a cat tilting its head, a raised name and a raised rim" },
      { img: "tag-scene-duo", zoom: [1.24, "50% 50%"], tier: "relief", concept: true, soon: true, alt: "Coming soon, can’t be ordered yet: render of a bone-shaped Relief tag on its ring, engraved with an owner holding their cat" },
      { img: "tag-{finish}-front", tier: "line", concept: true, frame: "stage", alt: "Front of the tag, {finishName}: Fatty in fine lines, head tilted, with the name under it" },
      { img: "tag-{finish}-back", tier: "line", concept: true, frame: "stage", alt: "Back of the tag, {finishName}, engraved with the phone number (206) 555-0148" },
      { img: "collar-gold", zoom: [1, "100% 0%"], tier: "line", finish: "gold", concept: true, chip: "collar not included", alt: "Render of a gold-tone pet ID tag hanging from the metal ring of a red collar, which is not included" },
      { img: "line-portrait", tier: "line", finish: "gold", concept: true, alt: "Close-up of Fatty’s fine-line portrait on gold tone, head tilted and eyes wide open" },
      { img: "tag-scene-{finish}", zoom: [1.24, "50% 50%"], tier: "line", concept: true, alt: "Render of a {finishName} bone-shaped pet ID tag with a fine-line portrait of a cat tilting its head and the name Fatty" },
    ],
    confirmLabel: "I checked the spelling and the phone number.",
    seoTitle: "Custom Pet Portrait ID Tag",
  },
  {
    handle: "portrait-keychain",
    kind: "disc",
    tierKind: { relief: "medal" }, // Relief is made on its own blank: a loop on top, the portrait up to the rim
    axes: ["tier", "finish", "size"], // only Relief has more than one size, so only Relief shows the choice
    defaults: { tier: "relief", finish: "gold", size: "35mm" }, // decided by the owner on 2026-12-22: the deep engraving is what the shop is about
    title: "Portrait Keychain",
    headline: "Custom Pet Portrait Keychain",
    lede: { relief: "The face you know, raised in metal. Laser-engraved deep from your photo, in an aged gold tone.", line: "The face you know, in fine lines. Laser-engraved flat from your photo, in one dark tone." },
    navLabel: "Keychains",
    wearer: "For your keys",
    summary: "A round disc with your pet’s portrait, on a large key ring you carry every day.",
    includes: ["Engraved round disc", "Connector ring", "Large key ring"],
    size: { label: "Round, about {size}" }, // {size} is the size that is chosen
    needsPhone: false,
    fields: {
      name: { label: "Name under the portrait", hint: "Optional.", template: "front.name" },
      line1: { label: "Back, line 1", hint: "Optional, like a name or a date.", template: "back.lines.0" },
      line2: { label: "Back, line 2", hint: "Optional short phrase.", template: "back.lines.1" },
    },
    gallery: [
      { img: "real-piece", tier: "relief", real: "Real piece · Relief", alt: "Finished Relief keychain held in a hand, engraved with the face of Fatty the cat, mouth open" },
      { img: "real-piece-close", tier: "relief", real: "Real piece · Relief", alt: "Close view of the finished Relief keychain showing the engraved eyes, whiskers and fur" },
      { canvas: "keychain", img: "relief-hero", zoom: [0.92, "50% 0%"], tier: "relief", concept: true, chip: "thickness and depth are approximate", alt: "3D model of the Relief keychain hanging from its ring" },
      { img: "real-relief-keychain-tabby", tier: "relief", real: "Customer photo · Relief", alt: "Finished Relief keychain engraved with a tabby cat, whiskers and collar standing up from the metal" },
      { img: "real-relief-keychain-cat", tier: "relief", real: "Customer photo · Relief", alt: "Finished gold-tone Relief keychain engraved with a cat looking up" },
      { img: "real-relief-keychain-spitz", tier: "relief", real: "Customer photo · Relief", alt: "Finished Relief keychain in a hand, engraved with a smiling fluffy dog" },
      { img: "disc-relief-gold-back", tier: "relief", concept: true, frame: "stage", alt: "Back of the Relief keychain, engraved with “Fatty” and “Home by six”" },
      { img: "real-line-keychain-collie", tier: "line", finish: "gold", real: "Real piece · Line", alt: "Finished Line keychain in gold tone, engraved with a black-and-white dog in dark lines" },
      { img: "real-line-keychain-poodle", tier: "line", finish: "gold", real: "Real piece · Line", alt: "Finished Line keychain in gold tone, held in a hand, engraved with a curly-haired dog" },
      { img: "real-line-keychain-papillon", tier: "line", finish: "silver", real: "Real piece · Line", alt: "Finished Line keychain in silver tone, held in a hand, engraved with a dog with large ears" },
      { img: "disc-{finish}-front", tier: "line", concept: true, frame: "stage", alt: "Front of the Line keychain, {finishName}: Fatty’s fine-line portrait with the name under it" },
      { img: "disc-{finish}-back", tier: "line", concept: true, frame: "stage", alt: "Back of the Line keychain, {finishName}, engraved with “Fatty” and “Home by six”" },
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
    headline: "Custom Pet Portrait Necklace",
    lede: { line: "A small portrait to keep close. Your pet in fine laser-engraved lines, on a round pendant and a fine metal chain." },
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
      { img: "necklace-{finish}", tier: "line", zoom: [1.22, "54% 0%"], concept: true, alt: "Render of a round {finishName} pendant on a metal chain, with a fine-line portrait of a cat looking to the side" },
      { img: "pendant-{finish}-front", tier: "line", concept: true, frame: "stage", alt: "Front of the pendant, {finishName}, engraved with Fatty looking to the side" },
      { img: "pendant-{finish}-back", tier: "line", concept: true, frame: "stage", alt: "Back of the pendant, {finishName}, engraved with “FATTY” and “BEST FRIEND”" },
    ],
    confirmLabel: "I checked the spelling and the chain length.",
    seoTitle: "Custom Pet Portrait Necklace",
  },
];

if (STORE.flags.reliefNecklace) {
  const neck = PRODUCTS.find((p) => p.handle === "portrait-necklace");
  neck.tierKind = { relief: "medal" }; // the blank of the Relief keychain, smaller
  neck.defaults.tier = "relief";
  neck.lede.relief = "Their face, raised in metal, to keep close. Laser-engraved deep, in an aged gold tone.";
  neck.size.relief = { label: "Round pendant, about 25 mm (1 in)", mm: 25 };
  neck.gallery.unshift(
    { img: "necklace-relief", zoom: [1.3, "50% 0%"], tier: "relief", concept: true, alt: "Render of a round Relief pendant hanging from a fine metal chain, with the raised portrait of a cat looking to the side" },
    { img: "pendant-relief-gold-front", tier: "relief", concept: true, frame: "stage", alt: "Front of the Relief pendant, seen straight on: Fatty looking to the side, with the loop for the chain at the top" },
    { img: "pendant-relief-gold-back", tier: "relief", concept: true, frame: "stage", alt: "Back of the Relief pendant, engraved with “Fatty” and “Best friend”" },
    { img: "necklace-relief-low", tier: "relief", concept: true, frame: "wide", alt: "Render of the Relief pendant from a low angle, showing the rim and the face raised above the background" }
  );
}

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
  size: { label: "Size", style: "chips", values: () => SIZES },
  chain: { label: "Chain length", style: "chips", values: () => CHAIN_LENGTHS },
};

/** Diameters, decided by the owner on 2026-12-22. All cost the same. */
export const SIZES = {
  "25mm": { name: "25 mm (1 in)", mm: 25 },
  "30mm": { name: "30 mm (1.2 in)", mm: 30 },
  "35mm": { name: "35 mm (1.4 in)", mm: 35 }, // the size of the finished piece in the photos, measured by the owner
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
