// Store configuration. Brand name, copy, images, specs, engraving lines, policies,
// production time and feature flags live here so they can be replaced in one place.
// Prices and inventory live in ./demo-fixture.js (demo only).

export const STORE = {
  brand: {
    name: "Fatty Forge", // the owner's choice of 2026-12-23, as in the logo; no trademark or domain check done (docs/open-items.md)
    tagline: "Custom pet portraits, laser-engraved in metal",
    // The drawings (mascot, face beside the name, browser icon) come in with tools/brand_art.py. Without them the pages show the name in letters.
  },

  // Shown next to every price of these engraving styles. Decided by the owner: Relief on 2026-12-22, Line on 2026-12-26.
  shipping: {
    freeTiers: ["relief", "line"],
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
    small: /^[A-Za-z0-9À-ÖØ-öø-ÿ .,'’\-&()#+!?:/@·•]$/u, // the small line on the tag with both of you; every sign has its width in tag-widths.js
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
    src: "v/f1837ae19c/assets/img/samples/fatty-sample.jpg",
    art: "v/f1837ae19c/assets/img/samples/fatty-sample-artwork.webp", // the owner's drawing in the same frame (scripts/sample_artwork.py): the previews engrave this
    label: "Fatty, mouth open",
    credit: "Photo of Fatty.",
    thumb: "pair-photo", // the same photo as a small picture
    crop: { cx: 0.5, cy: 0.319, zoom: 1.57 }, // the framing of the finished keychain, just inside the edge of the drawing
  },
  // For the tag with both of them: the owner's drawing, cut out as on the finished tag (scripts/duo_sample.py). Their photo itself is never published.
  duo: {
    src: "v/f1837ae19c/assets/img/samples/duo-sample-artwork.webp",
    label: "Fatty with the owner",
    credit: "Drawing of Fatty with the owner.",
    thumb: "v/f1837ae19c/assets/img/samples/duo-sample-thumb.webp",
    w: 1200,
    h: 1381,
    crop: { cx: 0.5, cy: 0.504, zoom: 1.02 }, // where the two of them are on the approved tag
  },
};

// Gallery entries
//   img      name in config/images.js; {finish} becomes gold or silver
//   tier     only shown for this engraving tier        finish  only shown for this finish        who  only shown for this choice of what is on the front
//   real     photo of a finished piece, with the label to show. Only for a tier the piece was really made in. Everything without it is a 3D render: that is
//            said once for all of them in the questions (views/home.js), and in the alt text of each.
//   note     small words under the picture, only where it would be misunderstood without them: something is in it that doesn't come with the piece, or it shows another piece
//   frame    "stage" = cut-out on the light stage; "wide" = a 4:3 frame, for a piece that runs out of two edges; default fills the frame
//   focus    CSS object-position for pictures the frame crops
//   zoom     for a cut-out: shown whole, then this much larger around this point (an edge the piece runs out of stays on the frame's edge)
//   canvas   name of a 3D view to turn by hand (views/view3d.js). `img` is the picture that stands there until the view has loaded, and
//            stays when it can't be shown; `alt` describes both.
export const PRODUCTS = [
  {
    handle: "portrait-id-tag",
    kind: "bone",
    tierKind: { relief: "boneRelief" }, // the raised rim of Relief needs room, so the portrait and the name sit a little higher
    whoKind: { duo: "boneDuo" }, // the two of them on the left, the words beside them
    axes: ["tier", "who", "finish"],
    // Relief and gold: decided by the owner on 2026-12-22, like the keychain. Both on the front: the tag shows whose pet it is (owner, 2026-12-23), and since 2026-12-25 it can be ordered
    defaults: { tier: "relief", who: "duo", finish: "gold" },
    before: { who: "pet" }, // what a design was that was saved before there was this choice
    title: "Portrait ID Tag",
    headline: "Pet Portrait ID Tag", // on the product page; the shorter title stays in the bag
    lede: { relief: "Their face on the front. Your number on the back. One bone-shaped tag, laser-engraved from your photo.", line: "Their face on the front. Your number on the back. One bone-shaped tag, laser-engraved from your photo.", duo: "You and your pet on the front. Your number on the back. Laser-engraved from your photo." },
    navLabel: "Pet ID Tags",
    wearer: "For your pet",
    summary: "A bone-shaped tag with you and your pet, or just your pet, on the front and your phone number on the back.",
    includes: ["Engraved bone tag", "Small split ring for the collar’s metal ring"],
    notIncluded: "Collar not included.",
    size: { label: "Bone, about 1.5 × 0.9 in (39 × 24 mm)" },
    needsPhone: true,
    fields: {
      name: { label: "Pet’s name", hint: "Optional. Goes under the portrait.", duoHint: "Optional. Stands large beside the two of you.", template: "front.name" },
      line1: { label: "Small line under the name", hint: "Optional, like “Girl · Born 2022”.", template: "front.words.small" }, // only on the tag with both
      phone: { label: "Phone number", hint: "Engraved large on the back.", template: "back.lines.0" },
      line2: { label: "Second line on the back", hint: "Optional, like a second number or “Microchipped”.", template: "back.lines.1" },
    },
    gallery: [
      { img: "tag-duo-relief-gold-front", tier: "relief", who: "duo", frame: "stage", alt: "Render of the front of the 3D-engraved tag: an owner holding their cat, beside them the name Fatty and “If I’m lost, call my human”" },
      { img: "tag-relief-gold-front", tier: "relief", who: "pet", frame: "stage", alt: "Render of the front of the 3D-engraved tag: Fatty with a tilted head, the name and the rim stand up from the metal" },
      { img: "tag-relief-gold-back", tier: "relief", frame: "stage", alt: "Render of the back of the 3D-engraved pet ID tag, engraved with the sample number (206) 555-0148" },
      { img: "tag-collar-duo", tier: "relief", who: "duo", frame: "wide", note: "Collar not included", alt: "Render of the 3D-engraved tag with an owner and their cat, hanging from the metal ring of a red collar, which is not included" },
      { img: "tag-scene-duo", zoom: [1.24, "50% 50%"], tier: "relief", who: "duo", alt: "Render of a bone-shaped 3D-engraved tag on its ring, engraved with an owner holding their cat" },
      { img: "relief-macro", tier: "relief", who: "pet", note: "Keychain shown", alt: "Close-up render of the 3D engraving, with strokes of fur around the eyes and nose" },
      { img: "tag-scene-relief", zoom: [1.24, "50% 50%"], tier: "relief", who: "pet", alt: "Render of a bone-shaped 3D-engraved pet ID tag with the raised portrait of a cat tilting its head, a raised name and a raised rim" },
      { img: "tag-{finish}-front", tier: "line", frame: "stage", alt: "Render of the front of the tag, {finishName}: Fatty in fine lines, head tilted, with the name under it" },
      { img: "tag-{finish}-back", tier: "line", frame: "stage", alt: "Render of the back of the tag, {finishName}, engraved with the phone number (206) 555-0148" },
      { img: "collar-gold", zoom: [1, "100% 0%"], tier: "line", finish: "gold", note: "Collar not included", alt: "Render of a gold-tone pet ID tag hanging from the metal ring of a red collar, which is not included" },
      { img: "line-portrait", tier: "line", finish: "gold", alt: "Close-up render of Fatty’s fine-line portrait on gold tone, head tilted and eyes wide open" },
      { img: "tag-scene-{finish}", zoom: [1.24, "50% 50%"], tier: "line", alt: "Render of a {finishName} bone-shaped pet ID tag with a fine-line portrait of a cat tilting its head and the name Fatty" },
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
    lede: { relief: "Your dog or cat, raised in metal. Laser-engraved deep from your photo, in an aged gold tone.", line: "Your dog or cat, in fine lines. Laser-engraved flat from your photo, in one dark tone." },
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
      { img: "real-piece", tier: "relief", real: "Real piece · 3D engraved", alt: "Finished 3D-engraved keychain held in a hand, engraved with the face of Fatty the cat, mouth open" },
      { img: "real-piece-close", tier: "relief", real: "Real piece · 3D engraved", alt: "Close view of the finished 3D-engraved keychain showing the engraved eyes, whiskers and fur" },
      { canvas: "keychain", img: "relief-hero", zoom: [0.92, "50% 0%"], tier: "relief", alt: "3D model of the 3D-engraved keychain hanging from its ring" },
      { img: "real-relief-keychain-tabby", tier: "relief", real: "Customer photo · 3D engraved", alt: "Finished 3D-engraved keychain engraved with a tabby cat, whiskers and collar standing up from the metal" },
      { img: "real-relief-keychain-cat", tier: "relief", real: "Customer photo · 3D engraved", alt: "Finished gold-tone 3D-engraved keychain engraved with a cat looking up" },
      { img: "real-relief-keychain-spitz", tier: "relief", real: "Customer photo · 3D engraved", alt: "Finished 3D-engraved keychain in a hand, engraved with a smiling fluffy dog" },
      { img: "disc-relief-gold-back", tier: "relief", frame: "stage", alt: "Render of the back of the 3D-engraved keychain, engraved with “Fatty” and “Home by six”" },
      { img: "real-line-keychain-collie", tier: "line", finish: "gold", real: "Real piece · Flat engraved", alt: "Finished flat-engraved keychain in gold tone, engraved with a black-and-white dog in dark lines" },
      { img: "real-line-keychain-poodle", tier: "line", finish: "gold", real: "Real piece · Flat engraved", alt: "Finished flat-engraved keychain in gold tone, held in a hand, engraved with a curly-haired dog" },
      { img: "real-line-keychain-papillon", tier: "line", finish: "silver", real: "Real piece · Flat engraved", alt: "Finished flat-engraved keychain in silver tone, held in a hand, engraved with a dog with large ears" },
      { img: "disc-{finish}-front", tier: "line", frame: "stage", alt: "Render of the front of the flat-engraved keychain, {finishName}: Fatty’s fine-line portrait with the name under it" },
      { img: "disc-{finish}-back", tier: "line", frame: "stage", alt: "Render of the back of the flat-engraved keychain, {finishName}, engraved with “Fatty” and “Home by six”" },
    ],
    confirmLabel: "I checked the spelling.",
    seoTitle: "Custom Pet Portrait Keychain",
  },
  {
    handle: "portrait-necklace",
    kind: "pendant",
    tierKind: { relief: "medal" }, // the blank of the Relief keychain, smaller
    axes: ["tier", "finish", "chain"],
    // Relief only, 25 mm (owner, 2026-12-25: "deep like the keychain"). No real money for it before the owner has seen a test engraving (docs/open-items.md).
    defaults: { tier: "relief", finish: "gold", chain: "18in" },
    title: "Portrait Necklace",
    headline: "Custom Pet Portrait Necklace",
    lede: { relief: "Your dog or cat, raised in metal, to keep close. Laser-engraved deep, in an aged gold tone." },
    navLabel: "Necklaces",
    wearer: "For you",
    summary: "A round pendant with your pet’s face in deep relief, on a fine metal chain.",
    includes: ["Engraved round pendant", "Fine metal chain in the length you choose"],
    size: { label: "Round pendant, about 1 in (25 mm)", mm: 25 },
    needsPhone: false,
    fields: {
      line1: { label: "Back, line 1", hint: "Optional, like a name.", template: "back.lines.0" },
      line2: { label: "Back, line 2", hint: "Optional, like a year.", template: "back.lines.1" },
    },
    gallery: [
      { img: "necklace-relief", zoom: [1.3, "50% 0%"], tier: "relief", alt: "Render of a round 3D-engraved pendant hanging from a fine metal chain, with the raised portrait of a cat looking to the side" },
      { img: "pendant-relief-gold-front", tier: "relief", frame: "stage", alt: "Render of the front of the 3D-engraved pendant, seen straight on: Fatty looking to the side, with the loop for the chain at the top" },
      { img: "pendant-relief-gold-back", tier: "relief", frame: "stage", alt: "Render of the back of the 3D-engraved pendant, engraved with “Fatty” and “Best friend”" },
      { img: "necklace-relief-low", tier: "relief", frame: "wide", alt: "Render of the 3D-engraved pendant from a low angle, showing the rim and the face raised above the background" },
    ],
    confirmLabel: "I checked the spelling and the chain length.",
    seoTitle: "Custom Pet Portrait Necklace",
  },
];

// Engraving tiers. Adding a tier = one entry here + its variants in the catalog (fixture now,
// Shopify later). The storefront, options and bag pick it up from config.
export const TIERS = {
  relief: {
    name: "3D engraved", // "Relief" and "Line" until 2026-12-26: an ordinary shopper did not know the words. The ids stay
    adj: "3D-engraved",
    title: "Deep relief engraving",
    description: "Laser-engraved deep into the metal, so the portrait stands up in 3D, and finished in an aged gold tone.",
  },
  line: {
    name: "Flat engraved",
    adj: "flat-engraved",
    title: "Fine-line engraving",
    description: "Your photo redrawn as a fine-line portrait, laser-engraved flat into the metal in one dark tone.",
  },
};

/** What the front of the tag shows. Both cost the same. The first one comes in Relief only (config/demo-fixture.js). */
export const WHO = {
  duo: { name: "You and your pet", note: "From one photo with both of you in it. You can add a name." },
  pet: { name: "Just your pet", note: "Their portrait, with the name under it." },
};

// Option axes a product can use, in display order. `personal`: says something about the customer, so it never reaches analytics (api/catalog.js). Shopify allows 3 options per product and
// Etsy 2 variations per listing, so each tier becomes its own Shopify product / Etsy listing
// and the remaining axes stay within those limits (tests/unit/catalog.test.mjs checks this).
export const AXES = {
  tier: { label: "Engraving", style: "cards", values: () => TIERS },
  who: { label: "On the front", style: "chips", values: () => WHO, personal: true },
  finish: { label: "Finish", style: "swatches", values: () => FINISHES },
  size: { label: "Size", style: "chips", values: () => SIZES },
  chain: { label: "Chain length", style: "chips", values: () => CHAIN_LENGTHS },
};

/** Diameters, decided by the owner on 2026-12-22. All cost the same. */
export const SIZES = {
  "25mm": { name: "1 in (25 mm)", mm: 25 },
  "30mm": { name: "1.2 in (30 mm)", mm: 30 },
  "35mm": { name: "1.4 in (35 mm)", mm: 35 }, // the size of the finished piece in the photos, measured by the owner
};

export const FINISHES = {
  silver: { name: "Silver tone", swatch: "linear-gradient(135deg,#fbf9f9,#d9d7d6 55%,#92908e)" },
  gold: { name: "Gold tone", swatch: "linear-gradient(135deg,#fbd49c,#eebd76 55%,#a47c3c)" },
};

export const CHAIN_LENGTHS = {
  "16in": { name: "16 in", detail: "Sits at the base of the neck" },
  "18in": { name: "18 in", detail: "Sits at the collarbone" },
};
