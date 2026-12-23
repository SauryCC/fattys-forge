import { html, $$ } from "../lib/dom.js";
import { picture, hasPicture, conceptChip, realChip, priceLine } from "./media.js";
import { getProduct, tierPrice } from "../api/catalog.js";
import { getDraft, setOption } from "../state.js";

/** Turn the customizer’s preview to its front or back. */
export function setFlip(flip, side) {
  if (!flip) return;
  flip.dataset.side = side;
  flip.querySelector(".face-front")?.setAttribute("aria-hidden", String(side !== "front"));
  flip.querySelector(".face-back")?.setAttribute("aria-hidden", String(side !== "back"));
}

/** Questions that only concern the collar tag stay on the tag page and in Help. */
const TAG_ONLY = ["Is the collar included?", "Is this an official license tag?"];

/** Link with an engraving style already chosen. The choice stays in memory, never in the address (see bindHome). */
const tierLink = (handle, tier, text, { cls = "text-link", to = "" } = {}) => html`<a class="${cls}" href="#/products/${handle}${to}" data-handle="${handle}" data-tier="${tier}">${text}</a>`;
const customizeRelief = (text) => tierLink("portrait-keychain", "relief", text, { cls: "btn btn-primary", to: "/customize/finish" });

/** What can be seen on the finished piece. Nothing here is a measurement or a promise about materials. */
const DEPTH = [
  ["Raised face", "Ears, cheeks and muzzle stand up from the metal."],
  ["Cut-away background", "The metal around the face is engraved down, so the portrait comes forward."],
  ["Fur, line by line", "Hair and whiskers are engraved as fine strokes that catch the light."],
];

const stepIcon = (inner) => html`<span class="step-icon" aria-hidden="true"><svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${inner}</svg></span>`;
const STEPS = [
  [html`<circle cx="12" cy="4.4" r="2"/><circle cx="12" cy="14.2" r="7.8"/><g fill="currentColor" stroke="none"><ellipse cx="12" cy="16.3" rx="2.5" ry="2"/><circle cx="8.8" cy="13.6" r="1.05"/><circle cx="10.9" cy="11.9" r="1.05"/><circle cx="13.1" cy="11.9" r="1.05"/><circle cx="15.2" cy="13.6" r="1.05"/></g>`, "Pick your piece", "Start with the Relief keychain, or go for a necklace or a pet ID tag."],
  [html`<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.7"/><path d="m3.5 17.5 5-4.5 3.5 3 4-4.5 4.5 4.5"/>`, "Add one clear photo", "Facing the camera, eyes clear, both ears in the frame. A phone photo is fine."],
  [html`<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>`, "Check the preview", "See your photo and your words on the piece before anything goes in your bag."],
  [html`<path d="M8.5 2.500h7v5L13.3 10h-2.600L8.5 7.500Z"/><path d="M12 12.500V17"/><path d="M4 20.500h16"/><path d="m8.7 17.3-1.5-1.500M15.3 17.300l1.5-1.5"/>`, "We laser-engrave it", "Each piece is made to order from your photo. Relief pieces ship free."],
];

/** One picture beside the last button: the mascot once its drawing is approved, the keychain on a set of keys until then. */
const closingPicture = () =>
  hasPicture("mascot")
    ? html`<div class="closing-mascot">${picture("mascot", { alt: "Drawing of Fatty in an apron, with a small hammer at an anvil", sizes: "(min-width: 900px) 340px, 66vw" })}</div>`
    : html`<figure class="closing-piece">${picture("relief-keys", { alt: "The Relief keychain on a large ring beside a house key", sizes: "(min-width: 1360px) 620px, (min-width: 900px) 46vw, 92vw" })}<span class="card-chip">${conceptChip()}</span></figure>`;

export function renderHome() {
  const key = getProduct("portrait-keychain");
  const neck = getProduct("portrait-necklace");
  const relief = tierPrice(key, "relief");
  return html`<div class="home">
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-grid">
      <div class="hero-copy">
        <p class="eyebrow">Custom pet portrait keychain</p>
        <h1 id="hero-title" tabindex="-1">Your pet, in deep relief.</h1>
        <p class="lede">Start with one clear photo. <span class="nb">We laser-engrave</span> the face deep into a round <span class="nb">gold-tone</span> keychain, so it stands up from the metal.</p>
        ${priceLine(relief, "relief")}
        <div class="cta-row">
          ${customizeRelief("Customize Your Keychain")}
          <a class="btn btn-secondary" href="#/how-it-works">See How It Works</a>
        </div>
      </div>
      <figure class="hero-piece">
        ${picture("relief-hero", { alt: "Round keychain in an aged gold tone, on a thick ring. Fatty’s face with an open mouth is raised from the metal.", sizes: "(min-width: 1024px) 660px, 100vw", eager: true })}
        <figcaption>${conceptChip()}</figcaption>
      </figure>
    </div>
  </section>

  <section class="band path" aria-labelledby="path-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="path-title">From photo to keychain.</h2>
        <p>One photo of Fatty, the artwork drawn from it, and the finished Relief keychain. Drag the circle to compare the photo with the artwork.</p>
      </div>
      <div class="path-grid">
        <figure class="cmp-figure">
          <div class="cmp">
            <div class="cmp-half cmp-photo">${picture("pair-photo", { alt: "Photo of Fatty facing the camera with an open mouth", sizes: "(min-width: 1024px) 420px, 82vw" })}</div>
            <div class="cmp-half cmp-art">${picture("real-artwork", { alt: "The same pose as detailed black-and-white engraving artwork", sizes: "(min-width: 1024px) 420px, 82vw" })}</div>
            <input class="cmp-range" type="range" min="0" max="100" value="50" step="1" aria-label="Compare the photo with the artwork" aria-valuetext="Half photo, half artwork">
            <span class="cmp-line" aria-hidden="true"><span></span></span>
          </div>
          <figcaption><span><b class="step-n" aria-hidden="true">1</b>The photo</span><span><b class="step-n" aria-hidden="true">2</b>The artwork</span></figcaption>
        </figure>
        <span class="path-arrow" aria-hidden="true"></span>
        <figure class="real-photo">
          <div class="real-frame">${picture("real-piece", { alt: "A finished gold-tone Relief keychain held in a hand. Fatty’s face with an open mouth is raised from the metal.", sizes: "(min-width: 1360px) 580px, (min-width: 1024px) 43vw, 92vw" })}<span class="card-chip">${realChip("Real piece · Relief")}</span></div>
          <figcaption><span><b class="step-n" aria-hidden="true">3</b>The finished keychain</span></figcaption>
        </figure>
      </div>
      <p class="path-more"><a class="text-link" href="#/help/photo-guide">Photo guide</a>${tierLink("portrait-keychain", "relief", "See the Relief keychain")}</p>
    </div>
  </section>

  <section class="band band-alt depth" aria-labelledby="depth-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="depth-title">See how deep it goes.</h2>
        <p>Deep laser engraving gives the portrait height and shadow, so it plays with the light instead of lying flat on the metal.</p>
      </div>
      <div class="depth-grid">
        <figure class="depth-low">${picture("relief-low", { alt: "The Relief keychain seen from just above the table: the face rises above the cut-away background, inside a raised rim", sizes: "(min-width: 1360px) 760px, (min-width: 768px) 56vw, 92vw" })}<span class="card-chip">${conceptChip()}</span></figure>
        <figure class="depth-macro">${picture("relief-macro", { alt: "Close-up of the Relief engraving: eyes, nose, whiskers and every tuft of fur catch the light", sizes: "(min-width: 1360px) 560px, (min-width: 768px) 41vw, 92vw" })}<span class="card-chip">${conceptChip()}</span></figure>
      </div>
      <ul class="facts">${DEPTH.map(([t, d]) => html`<li><h3>${t}</h3><p>${d}</p></li>`)}</ul>
    </div>
  </section>

  <section class="band order" aria-labelledby="order-title">
    <div class="wrap">
      <div class="section-head"><h2 id="order-title">How to order.</h2></div>
      <ol class="order-steps">${STEPS.map(([icon, t, d]) => html`<li>${stepIcon(icon)}<h3>${t}</h3><p>${d}</p></li>`)}</ol>
    </div>
  </section>

  <section class="band band-alt" aria-labelledby="pieces-title">
    <div class="wrap">
      <div class="section-head"><h2 id="pieces-title">Choose your piece.</h2></div>
      <div class="pieces">
        ${piece({ product: key, tier: "relief", img: "relief-tall", title: "Relief Keychain", text: "Our deepest engraving. The face stands up from the metal, in an aged gold tone.", cta: "Shop the Relief Keychain", big: true })}
        ${piece({ product: key, tier: "line", img: "keychain-gold", title: "Line Keychain", text: "The same artwork as fine, flat lines in one dark tone.", cta: "Shop the Line Keychain" })}
        ${piece({ product: neck, tier: "line", img: "necklace-gold", title: "Portrait Necklace", text: "A small round pendant on a fine metal chain.", cta: "Shop Necklaces" })}
      </div>
      <p class="tag-line">Shopping for the collar instead? <a class="text-link" href="#/products/portrait-id-tag">See pet ID tags</a></p>
    </div>
  </section>

  <section class="band" aria-labelledby="faq-title">
    <div class="wrap faq-grid">
      <h2 id="faq-title">Questions</h2>
      ${faq(FAQ.filter(([q]) => !TAG_ONLY.includes(q)))}
    </div>
  </section>

  <section class="closing" aria-labelledby="close-title">
    <div class="wrap closing-grid">
      ${closingPicture()}
      <div class="closing-copy">
        <h2 id="close-title">Got a photo of that face?</h2>
        <p>Turn it into a keychain you carry every day.</p>
        ${customizeRelief("Customize Your Keychain")}
        ${priceLine(relief, "relief")}
      </div>
    </div>
  </section>
  </div>`;
}

/** One product card. The whole card is a link that opens the product with this engraving style chosen. */
function piece({ product, tier, img, title, text, cta, big = false }) {
  return html`<a class="product-card ${big ? "is-big" : ""}" href="#/products/${product.handle}" data-handle="${product.handle}" data-tier="${tier}">
    <div class="card-media">${picture(img, { alt: "", sizes: big ? "(min-width: 1360px) 740px, (min-width: 900px) 56vw, 92vw" : "(min-width: 1360px) 540px, (min-width: 900px) 40vw, 92vw" })}<span class="card-chip">${conceptChip()}</span></div>
    <div class="card-body">
      <h3>${title}</h3>
      <p class="muted">${text}</p>
      ${priceLine(tierPrice(product, tier), tier)}
      <span class="text-link" aria-hidden="true">${cta}</span>
    </div>
  </a>`;
}

export const FAQ = [
  ["Is the collar included?", "No. You get the engraved tag and a small split ring to attach it to the collar your pet already wears."],
  ["Will the engraving look exactly like the preview?", "No. The preview shows where your photo and text go on the piece. With Relief, your pet’s face is laser-engraved deep into the metal so it stands up in 3D. With Line, your photo is redrawn as a fine-line portrait and laser-engraved flat into the metal in one dark tone, so it reads like a sketch rather than a photo."],
  ["What kind of photo works best?", html`One pet, facing the camera, eyes clear and both ears in the frame, in even daylight. See the <a href="#/help/photo-guide">photo guide</a>.`],
  ["Does it work for dark-coated pets?", "Dark areas engrave as solid dark fill, so detail inside a black coat can merge together. A bright, evenly lit photo helps. We’re testing dark coats and long-haired cats and will show real results here before launch."],
  ["Is this an official license tag?", "No. It’s an ID tag with your contact number. It doesn’t replace a city or county license tag, and it isn’t a tracker or a microchip."],
  ["Can the keychain or necklace have a phone number?", "They don’t need one. You can add a name or a short line on the back instead."],
  ["Is shipping free?", "Yes, for every Relief piece. Shipping for Line pieces is still being set."],
  ["When will my order ship?", html`Processing and shipping times are still being set. They’ll be listed in <a href="#/help/processing-and-shipping">Help</a> before we take orders.`],
];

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
}
