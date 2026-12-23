// Title and description of every page that has an address of its own, for search results, browser tabs and shared links.
// One entry per page: a page without one is not built, and "#/…" links to it stay as they are (lib/address.js).
//   title        up to 60 characters together with the shop's name, which is added behind it
//   description  up to 155 characters together with `prototype`, which is added while prices are demo prices or the site is closed to search
//   {reliefPrice} is filled in from config/demo-fixture.js
import { STORE } from "./store.js";

export const SEO = {
  prototype: " Prototype, demo prices.",
  pages: {
    "": {
      title: "Engraved Pet Portraits from Your Photo",
      description: "One clear photo becomes a laser-engraved pet portrait in metal. Shop deep relief keychains, necklaces and pet ID tags.",
    },
    "products/portrait-keychain": {
      title: "Custom Pet Portrait Keychain, Deep Relief",
      description: "Your pet’s face, laser-engraved deep so it rises from the metal. Made from one photo. Relief is {reliefPrice} with free shipping.",
    },
    "products/portrait-necklace": {
      title: "Custom Pet Portrait Necklace from Photo",
      description: STORE.flags.reliefNecklace
        ? "Your pet’s face, laser-engraved deep on a round pendant with a fine metal chain. Relief is {reliefPrice} with free shipping."
        : "A small round pendant with your pet’s portrait in fine engraved lines. Gold or silver tone, on a fine metal chain.",
    },
    "products/portrait-id-tag": {
      title: "Pet Portrait ID Tag, Engraved from a Photo",
      description: "Their face on the front. Your phone number, large, on the back. A bone-shaped pet ID tag engraved from your photo.",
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
