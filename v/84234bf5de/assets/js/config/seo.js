// Title and description of every page that has an address of its own, for search results, browser tabs and shared links.
// One entry per page: a page without one is not built, and "#/…" links to it stay as they are (lib/address.js).
//   title        up to 60 characters together with the shop's name, which is added behind it
//   description  up to 155 characters together with `prototype`, which is added while prices are demo prices or the site is closed to search
//   {reliefPrice} is filled in from config/demo-fixture.js

export const SEO = {
  prototype: " Prototype, demo prices.",
  pages: {
    "": {
      title: "Engraved Dog and Cat Portraits from a Photo",
      description: "Your dog or cat, laser-engraved in metal from one photo and never copied. Keychains, necklaces and pet ID tags.",
    },
    "products/portrait-keychain": {
      title: "Custom Pet Portrait Keychain, 3D Engraved",
      description: "Your dog or cat, engraved deep so the face rises from the metal. Made from one photo. 3D engraved: {reliefPrice}, free shipping.",
    },
    "products/portrait-necklace": {
      title: "Custom Pet Portrait Necklace from Photo",
      description: "Your dog or cat, laser-engraved deep on a round pendant with a fine metal chain. Made from one photo. {reliefPrice}, free shipping.",
    },
    "products/portrait-id-tag": {
      title: "Pet Portrait ID Tag, Engraved from a Photo",
      description: "You and your dog or cat on the front, your phone number on the back. A bone-shaped ID tag, laser-engraved from your photo.",
    },
    "how-it-works": {
      title: "How Custom Pet Engraving Works",
      description: "Choose a piece, add a photo, preview both sides. See how a pet photo becomes a laser-engraved portrait in metal.",
    },
    help: {
      title: "Help with Your Custom Pet Portrait",
      description: "Photo tips, sizes, attaching a tag, shipping and changes. Find what you need before you design your engraved piece.",
    },
  },
};
