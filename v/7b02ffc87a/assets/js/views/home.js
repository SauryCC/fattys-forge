import { html, $$ } from "../lib/dom.js";
import { picture, hasPicture, conceptChip, realChip, priceLine } from "./media.js";
import { getProduct, tierPrice } from "../api/catalog.js";
import { STORE } from "../config/store.js";
import { getDraft, setOption } from "../state.js";
import { bindScenes } from "./scenes.js";

/** Turn the customizer’s preview to its front or back. */
export function setFlip(flip, side) {
  if (!flip) return;
  flip.dataset.side = side;
  flip.querySelector(".face-front")?.setAttribute("aria-hidden", String(side !== "front"));
  flip.querySelector(".face-back")?.setAttribute("aria-hidden", String(side !== "back"));
}

/** Link with an engraving style already chosen. The choice stays in memory, never in the address (see bindHome). */
const tierLink = (handle, tier, text, { cls = "more", to = "" } = {}) => html`<a class="${cls}" href="#/products/${handle}${to}" data-handle="${handle}" data-tier="${tier}">${text}</a>`;
const customizeRelief = (text) => tierLink("portrait-keychain", "relief", text, { cls: "btn btn-primary", to: "/customize/finish" });

const NECK_RELIEF = STORE.flags.reliefNecklace;

/** What can be seen on the finished piece. Nothing here is a measurement or a promise about materials. */
const DEPTH = [
  ["The face rises.", "Ears, cheeks and muzzle stand up from the metal."],
  ["The background drops.", "The metal around the face is engraved down, so the portrait comes forward."],
  ["The fur stays.", "Hair and whiskers are engraved as fine strokes that catch the light."],
];

/** What makes a piece the only one. The bag keeps to it (api/cart.js), so none of this is only a line of advertising. */
const ONE = [
  ["Personal.", "Your photo, your words, your choice of piece. Every one starts with somebody’s pet."],
  ["Made once.", "We make one piece from each photo. No copies, and the artwork is never used for anyone else."],
  ["Then deleted.", STORE.promises.deletion],
];

const STEPS = [
  ["Pick your piece.", "Start with the Relief keychain, or choose a necklace or pet ID tag."],
  ["Add one clear photo.", "Eyes clear, both ears in the frame. Then see your photo and your words laid out on the piece."],
  ["Approve your artwork.", "After you order, we draw the artwork from your photo. Nothing is engraved until you approve it."],
  ["We laser-engrave it.", STORE.promises.timing],
];

/** One picture beside the last button: the mascot once its drawing is approved, the keychain on a set of keys until then. */
const closingPicture = () =>
  hasPicture("mascot")
    ? html`<div class="closing-mascot">${picture("mascot", { alt: "Illustration of Fatty the cat in a denim apron, holding a small hammer and a medal at an anvil", sizes: "(min-width: 900px) 500px, 80vw" })}<p class="disclosure">Fatty, our shop cat. Illustration.</p></div>`
    : html`<figure class="closing-piece">${picture("relief-keys", { alt: "Render of the Relief keychain on a large key ring with a silver-colored house key", sizes: "(min-width: 900px) 62vw, 106vw" })}</figure>`; // 106vw: no phone needs the 2400 file

export function renderHome() {
  const key = getProduct("portrait-keychain");
  const neck = getProduct("portrait-necklace");
  const relief = tierPrice(key, "relief");
  // On a phone the close-up is cropped at the sides, drawn about 200vw wide. 121vw keeps every phone (360 to 440 px, 2 or 3 dots each) on the 1600 file: the next one is twice as heavy, times three lights.
  const lightSizes = "(min-width: 768px) 100vw, 121vw";
  return html`<div class="home">
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-grid">
      <div class="hero-copy">
        <div class="hero-say">
          <p class="eyebrow">Personalized pet portraits</p>
          <h1 id="hero-title" tabindex="-1"><span>One of one.</span> <span>Just like them.</span></h1>
        </div>
        <div class="hero-buy">
          <p class="lede">Your photo, laser-engraved deep into a gold-tone keychain. Each photo makes one piece, so yours is the only one in the world.</p>
          ${priceLine(relief, "relief")}
          <div class="cta-row">
            ${customizeRelief("Customize Your Keychain")}
            <a class="more" href="#/how-it-works">See how it works</a>
          </div>
        </div>
      </div>
      <figure class="hero-piece">
        ${picture("relief-hero", { alt: "Render of a round gold-tone keychain with a cat’s face engraved in deep relief inside a raised rim", sizes: "(min-width: 1024px) 660px, 84vw", eager: true })}
        <figcaption>${conceptChip()}</figcaption>
      </figure>
    </div>
  </section>

  <section class="band path" aria-labelledby="path-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="path-title">From photo to keychain.</h2>
        <p>One photo. The artwork drawn from it. The finished keychain.</p>
      </div>
      <div class="path-grid">
        <figure class="cmp-figure">
          <div class="cmp">
            <div class="cmp-half cmp-photo">${picture("pair-photo", { alt: "Photo of Fatty the cat facing the camera, mouth open and both ears in view", sizes: "(min-width: 1440px) 670px, (min-width: 768px) 48vw, 100vw" })}</div>
            <div class="cmp-half cmp-art">${picture("real-artwork", { alt: "Black-and-white engraving artwork of Fatty in the same pose as the photo", sizes: "(min-width: 1440px) 670px, (min-width: 768px) 48vw, 100vw" })}</div>
            <input class="cmp-range" type="range" min="0" max="100" value="50" step="1" aria-label="Compare the photo with the artwork" aria-valuetext="Half photo, half artwork">
            <span class="cmp-line" aria-hidden="true"><span></span></span>
          </div>
          <figcaption><strong>The photo. The artwork.</strong> Drag to compare them.</figcaption>
        </figure>
        <figure class="real-photo">
          <div class="real-frame">${picture("real-piece", { alt: "Finished Relief keychain held in a hand, engraved with the face of Fatty the cat, mouth open", sizes: "(min-width: 1440px) 670px, (min-width: 768px) 48vw, 100vw" })}</div>
          <figcaption><strong>The finished keychain.</strong> ${realChip("Real piece · Relief")}</figcaption>
        </figure>
      </div>
      <p class="path-more"><a class="more" href="#/help/photo-guide">Choose a good photo</a>${tierLink("portrait-keychain", "relief", "See the Relief keychain")}</p>
    </div>
  </section>

  <section class="band one" aria-labelledby="one-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="one-title">One photo. One piece.</h2>
        <p>There’s only one of your pet. There’s only one of this, too.</p>
      </div>
      <ul class="one-list">${ONE.map(([t, d]) => html`<li><h3>${t}</h3><p>${d}</p></li>`)}</ul>
    </div>
  </section>

  <section class="depth" aria-labelledby="depth-title">
    <div class="wrap section-head">
      <h2 id="depth-title">Depth you can see.</h2>
      <p>A flat mark stays on the surface. Relief gives the face height and shadow, so it changes as you turn it in the light.</p>
    </div>
    <div class="turn" data-turn>
      <div class="turn-stage">
        <div class="wrap turn-grid">
          <div class="turn-piece">
            ${picture("relief-hero", { alt: "Render of the Relief keychain hanging from its ring, turned slightly to the side", sizes: "(min-width: 900px) 660px, 72vw" })}
            <canvas aria-hidden="true"></canvas>
          </div>
          <ul class="facts">${DEPTH.map(([t, d]) => html`<li data-fact><h3>${t}</h3><p>${d}</p></li>`)}</ul>
        </div>
      </div>
    </div>
    <div class="light" data-light>
      ${[1, 2, 3].map((n) => (n === 1 ? picture("relief-light-1", { alt: "Close-up render of the Relief engraving: eyes, nose, whiskers and strokes of fur, lit from the side", sizes: lightSizes }) : html`<span aria-hidden="true">${picture(`relief-light-${n}`, { alt: "", sizes: lightSizes })}</span>`))}
    </div>
    <p class="wrap disclosure">${conceptChip()} The turning keychain and the close-up are 3D renders of the finished piece above.</p>
  </section>

  <section class="band order" aria-labelledby="order-title">
    <div class="wrap">
      <div class="section-head"><h2 id="order-title">Four steps to yours.</h2></div>
      <ol class="order-steps">${STEPS.map(([t, d]) => html`<li><h3>${t}</h3><p>${d}</p></li>`)}</ol>
    </div>
  </section>

  <section class="band pieces-band" aria-labelledby="pieces-title">
    <div class="wrap">
      <div class="section-head"><h2 id="pieces-title">Choose your piece.</h2></div>
      <div class="pieces">
        ${piece({ product: key, tier: "relief", img: "relief-tall", title: "Relief Keychain", text: "Our deepest engraving. The face rises from the metal in an aged gold tone.", cta: "Shop the Relief Keychain", big: true })}
        ${piece({ product: key, tier: "line", img: "keychain-gold", title: "Line Keychain", text: "Your pet in fine, flat lines, in one dark tone. Gold or silver tone.", cta: "Shop the Line Keychain" })}
        ${NECK_RELIEF
          ? piece({ product: neck, tier: "relief", img: "necklace-relief", title: "Portrait Necklace", text: "A round pendant in deep relief, on a fine metal chain. Also in fine-line engraving.", cta: "Shop Necklaces" })
          : piece({ product: neck, tier: "line", img: "necklace-gold", title: "Portrait Necklace", text: "A small round pendant in fine-line engraving, on a fine metal chain.", cta: "Shop Necklaces" })}
      </div>
      <p class="disclosure">${conceptChip()} Product pictures are 3D renders, not photos.</p>
      <p class="tag-line">Shopping for the collar instead? <a class="more" href="#/products/portrait-id-tag">See pet ID tags</a></p>
    </div>
  </section>

  <section class="band faq-band" aria-labelledby="faq-title">
    <div class="wrap faq-grid">
      <h2 id="faq-title">Before you order.</h2>
      ${faq(questions(12, 9, 1, 2, 3, 4, 5, 6, 10, 11))}
    </div>
  </section>

  <section class="closing" aria-labelledby="close-title">
    <div class="closing-grid">
      <div class="closing-copy">
        <h2 id="close-title">Got a photo of that face?</h2>
        <p class="lede">Put it on the keys you carry every day.</p>
        ${priceLine(relief, "relief")}
        ${customizeRelief("Customize Your Keychain")}
        ${hasPicture("mascot") ? "" : html`<p class="disclosure">${conceptChip()}</p>`}
      </div>
      ${closingPicture()}
    </div>
  </section>
  </div>`;
}

/** One product. The whole tile is a link that opens the product with this engraving style chosen. */
function piece({ product, tier, img, title, text, cta, big = false }) {
  return html`<a class="product-card ${big ? "is-big" : ""}" href="#/products/${product.handle}" data-handle="${product.handle}" data-tier="${tier}">
    <div class="card-body">
      <h3>${title}</h3>
      <p>${text}</p>
      ${priceLine(tierPrice(product, tier), tier)}
      <span class="more" aria-hidden="true">${cta}</span>
    </div>
    <div class="card-media">${picture(img, { alt: "", sizes: big ? "(min-width: 900px) 640px, 92vw" : "(min-width: 1440px) 660px, (min-width: 900px) 48vw, 92vw" })}</div>
  </a>`;
}

/** The questions in the order of the copy deck. Number 8 is only for the tag page and Help. 9 to 11 were added when the owner decided the policies, 12 with “one photo, one piece”. */
export const FAQ = [
  ["Will the engraving look exactly like the preview?", "No. The preview only shows where your photo and words go. After you order, we draw the artwork and you approve it. Relief is engraved deep, so the face stands up in 3D. Line is a flat, fine-line portrait in one dark tone, more like a sketch than a photo."],
  ["What photo works best?", html`One pet, facing the camera, with clear eyes and both ears in the frame. Even daylight helps. A phone photo is fine. Use the original, not a screenshot. See the <a href="#/help/photo-guide">photo guide</a>.`],
  ["Does it work for black or dark-coated pets?", "It is harder. Dark areas can merge, so detail inside a black coat may be lost. Use a bright, evenly lit photo and check that the eyes and ears stand out in the preview. We don’t have dark-coat samples to show yet."],
  ["What is the difference between Relief and Line?", `Relief is engraved deep, so the face stands up from the metal. It comes in an aged gold tone. Line is engraved flat in fine, dark lines, in gold or silver tone.${NECK_RELIEF ? "" : " The necklace comes in Line only."}`],
  ["How big are the pieces?", html`The Relief keychain comes in 25, 30 or 35&nbsp;mm (1, 1.2 or 1.4&nbsp;in) across, and the Line keychain is about 35&nbsp;mm. A US quarter is about 24&nbsp;mm. ${NECK_RELIEF ? html`The Relief pendant is about 25&nbsp;mm, the Line pendant about 19&nbsp;mm.` : html`The pendant is about 19&nbsp;mm, about the width of a US penny.`} The bone tag is about 39&nbsp;×&nbsp;24&nbsp;mm. These are sample specs, and final sizes will be confirmed before launch.`],
  ["Is shipping free?", "Yes, for every Relief piece. The cost for Line pieces is still being set. We ship to the United States only."],
  ["Can I add a name or a message?", "Yes. Keychains and necklaces have room for up to two short lines on the back. The Line keychain can also carry a name on the front."],
  ["Does the tag replace a license or a microchip?", "No. It is an ID tag with your contact number. It does not replace a city or county license tag, and it is not a tracker or a microchip. The collar is not included."],
  ["Do I see the artwork before you engrave it?", "Yes. After you order, we draw the engraving artwork from your photo and show it to you. We engrave it only once you approve it."],
  ["How long does it take?", STORE.promises.timing],
  ["What if something goes wrong, or I change my mind?", `${STORE.promises.mistake} ${STORE.promises.damaged} ${STORE.promises.cancel}`],
  ["Why only one piece from each photo?", `So yours is the only one. ${STORE.promises.onePiece} ${STORE.promises.deletion} Want a second piece? Choose a different photo.`],
];
export const questions = (...numbers) => numbers.map((n) => FAQ[n - 1]);

export function faq(items = FAQ) {
  return html`<div class="faq">${items.map(([q, a]) => html`<details><summary>${q}</summary><div class="faq-a"><p>${a}</p></div></details>`)}</div>`;
}

export function bindHome(root) {
  $$("a[data-tier]", root).forEach((a) =>
    a.addEventListener("click", () => {
      const product = getProduct(a.dataset.handle);
      setOption(getDraft(product.handle), product, "tier", a.dataset.tier);
    })
  );
  $$(".cmp-range", root).forEach((range) => {
    const show = () => {
      const v = Number(range.value);
      range.parentElement.style.setProperty("--x", `${v}%`);
      range.setAttribute("aria-valuetext", v >= 100 ? "Photo only" : v <= 0 ? "Artwork only" : v === 50 ? "Half photo, half artwork" : `${v} percent photo, ${100 - v} percent artwork`);
    };
    range.addEventListener("input", show);
    show();
  });
  bindScenes(root);
}
