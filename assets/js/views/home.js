import { html, $$ } from "../lib/dom.js";
import { picture, conceptChip, realChip } from "./media.js";
import { getProduct, reconcile, tierPrice } from "../api/catalog.js";
import { getDraft, changed } from "../state.js";
import { money } from "../lib/format.js";
import { STORE } from "../config/store.js";

/** Turn the customizer’s preview to its front or back. */
export function setFlip(flip, side) {
  if (!flip) return;
  flip.dataset.side = side;
  flip.querySelector(".face-front")?.setAttribute("aria-hidden", String(side !== "front"));
  flip.querySelector(".face-back")?.setAttribute("aria-hidden", String(side !== "back"));
}

/** The mosaic in the Fatty chapter: camera photos, each used once on the page. `area` is the place in the grid. */
const FATTY = [
  { img: "fatty-profile", area: "profile", caption: "On watch", alt: "Fatty sitting upright in profile, looking into the light", sizes: "(min-width: 1360px) 540px, (min-width: 768px) 41vw, 100vw" },
  { img: "fatty-glance", area: "glance", caption: "Unconvinced", alt: "Fatty with the head tilted, giving a sideways look", sizes: "(min-width: 1360px) 760px, (min-width: 768px) 56vw, 100vw" },
  { img: "fatty-laugh", area: "laugh", caption: "Mid-laugh", alt: "Fatty with flattened ears and a wide open mouth, as if laughing", sizes: "(min-width: 1360px) 400px, (min-width: 768px) 30vw, 50vw" },
  { img: "fatty-yawn", area: "yawn", caption: "Mid-yawn", alt: "Fatty in the middle of a big yawn, eyes narrowed", sizes: "(min-width: 1360px) 400px, (min-width: 768px) 30vw, 50vw" },
];

/** Questions that only concern the collar tag stay on the tag page and in Help. */
const TAG_ONLY = ["Is the collar included?", "Is this an official license tag?"];

/** Link with an engraving style already chosen. The choice stays in memory, never in the address (see bindHome). */
const tierLink = (handle, tier, text, { cls = "text-link", to = "" } = {}) => html`<a class="${cls}" href="#/products/${handle}${to}" data-handle="${handle}" data-tier="${tier}">${text}</a>`;
const customizeRelief = (text) => tierLink("portrait-keychain", "relief", text, { cls: "btn btn-primary", to: "/customize/finish" });

export function renderHome() {
  const key = getProduct("portrait-keychain");
  const neck = getProduct("portrait-necklace");
  const demo = STORE.mode.demo;
  const reliefPrice = tierPrice(key, "relief");
  return html`<div class="home">
  <section class="hero night" aria-labelledby="hero-title">
    <div class="hero-grid">
      <div class="hero-copy">
        <p class="eyebrow">Relief keychain</p>
        <h1 id="hero-title" tabindex="-1">The face you’d know anywhere, raised in metal.</h1>
        <div class="cta-row">
          ${customizeRelief("Customize Your Keychain")}
          <a class="btn btn-secondary" href="#/how-it-works">See How It Works</a>
        </div>
        <p class="lede">Your pet’s portrait, carved in shallow 3D from your photo, on a round keychain you carry every day.</p>
        ${reliefPrice != null ? html`<p class="price-note">Relief keychain ${money(reliefPrice)} <span class="demo-label">${STORE.mode.demoLabel}</span></p>` : ""}
      </div>
      <figure class="hero-piece">
        ${picture("relief-hero", { alt: "Round keychain in an aged gold tone, on a thick ring. Fatty’s face with an open mouth is raised from the metal.", sizes: "(min-width: 1024px) 660px, 100vw", eager: true })}
        <figcaption>${conceptChip()}</figcaption>
      </figure>
    </div>
  </section>

  <section class="band real" aria-labelledby="real-title">
    <div class="wrap real-grid">
      <figure class="real-photo">
        ${picture("real-piece", { alt: "A finished gold-tone Relief keychain held in a hand. Fatty’s face with an open mouth is raised from the metal.", sizes: "(min-width: 1360px) 660px, (min-width: 900px) 48vw, 92vw" })}
        <figcaption>${realChip("Real piece · Relief")}</figcaption>
      </figure>
      <div class="real-copy">
        <p class="eyebrow">Real piece</p>
        <h2 id="real-title">This one’s real.</h2>
        <p>Fatty’s portrait on a finished Relief keychain, photographed in the hand. The face is raised from the metal, so the eyes, the whiskers and the fur catch the light. The concept preview above is modeled on this piece.</p>
        <figure class="artwork">
          ${picture("real-artwork", { alt: "Detailed black-and-white drawing of Fatty’s face with an open mouth", sizes: "(min-width: 900px) 220px, 132px" })}
          <figcaption>The artwork it was engraved from.</figcaption>
        </figure>
        ${tierLink("portrait-keychain", "relief", "See the Relief keychain")}
        <p class="small muted">The other pieces on this page are concept previews.</p>
      </div>
    </div>
  </section>

  <section class="chapter night" aria-labelledby="fatty-title">
    <div class="chapter-lead">
      ${picture("fatty-gaze", { alt: "Fatty, a golden cat with a round face and bright green eyes, looking up and to the side", sizes: "(min-width: 900px) 76vw, 170vw", cls: "chapter-photo" })}
      <div class="wrap">
        <div class="chapter-copy">
          <p class="eyebrow">Our brand ambassador</p>
          <h2 id="fatty-title">Meet Fatty.</h2>
          <p>Golden coat, green eyes, and a look for every occasion.</p>
        </div>
      </div>
    </div>
    <ul class="mosaic">
      ${FATTY.map((m) => html`<li class="m-${m.area}"><figure>${picture(m.img, { alt: m.alt, sizes: m.sizes })}<figcaption>${m.caption}</figcaption></figure></li>`)}
    </ul>
  </section>

  <section class="band" aria-labelledby="pe-title">
    <div class="wrap photo-grid">
      <div class="photo-copy">
        <p class="eyebrow">From your photo</p>
        <h2 id="pe-title">The little things are the point.</h2>
        <p>Your photo is redrawn as a portrait, then engraved into the metal with the details you’d know anywhere. For Fatty, that’s the dark stripes between the ears and those round, dark-rimmed eyes.</p>
        <ol class="callout-legend">
          <li><span class="marker" aria-hidden="true">1</span>Dark stripes between the ears</li>
          <li><span class="marker" aria-hidden="true">2</span>Round eyes with dark rims</li>
        </ol>
        <p>Pick a photo with clear eyes, both ears in the frame and even light. A phone photo is fine.</p>
        <a class="text-link" href="#/help/photo-guide">Photo guide</a>
      </div>
      <figure class="cmp-figure">
        <div class="cmp">
          <div class="cmp-half cmp-photo">${picture("fatty-close", { alt: "Close-up photo of Fatty’s face, head slightly tilted", sizes: "(min-width: 1360px) 660px, (min-width: 900px) 50vw, 92vw" })}</div>
          <div class="cmp-half cmp-metal">${picture("fatty-close-engraved", { alt: "The same framing as a fine-line engraving on gold tone (concept preview)", sizes: "(min-width: 1360px) 660px, (min-width: 900px) 50vw, 92vw" })}<span class="cmp-chip">${conceptChip("Concept preview · Line")}</span></div>
          <span class="marker marker-on" style="left:39%;top:35%" aria-hidden="true">1</span>
          <span class="marker marker-on" style="left:24%;top:50%" aria-hidden="true">2</span>
          <input class="cmp-range" type="range" min="0" max="100" value="50" step="1" aria-label="Compare the photo with the engraving" aria-valuetext="Half photo, half engraving">
          <span class="cmp-line" aria-hidden="true"><span></span></span>
        </div>
        <figcaption class="small muted">Drag to compare the photo with its engraving. Real detail depends on your photo, the fur and the finish.</figcaption>
      </figure>
    </div>
  </section>

  <section class="band night styles" aria-labelledby="styles-title">
    <div class="wrap">
      <div class="section-head">
        <p class="eyebrow">Line or Relief</p>
        <h2 id="styles-title">Two ways to engrave.</h2>
      </div>
      <div class="styles-grid">
        <figure class="style-card">
          <div class="style-media">${picture("relief-macro", { alt: "Close-up of a Relief engraving: Fatty’s face stands up from the metal, every strand of fur catches the light", sizes: "(min-width: 1360px) 640px, (min-width: 768px) 46vw, 92vw" })}<span class="card-chip">${conceptChip()}</span></div>
          <figcaption>
            <h3>Relief</h3>
            <p>Carved in shallow 3D, so the face stands up from the metal. Gold tone only.</p>
            ${tierLink("portrait-keychain", "relief", "See the Relief keychain")}
          </figcaption>
        </figure>
        <figure class="style-card">
          <div class="style-media">${picture("macro-line", { alt: "Close-up of a Line engraving: flat, dark fine lines on brushed gold tone", sizes: "(min-width: 1360px) 640px, (min-width: 768px) 46vw, 92vw" })}<span class="card-chip">${conceptChip()}</span></div>
          <figcaption>
            <h3>Line</h3>
            <p>Fine lines in one dark tone, flat in the metal, like an ink sketch. Gold tone or silver tone.</p>
            ${tierLink("portrait-keychain", "line", "See the Line keychain")}
          </figcaption>
        </figure>
      </div>
    </div>
  </section>

  <section class="band" aria-labelledby="foryou-title">
    <div class="wrap">
      <div class="section-head">
        <p class="eyebrow">Keychains and necklaces</p>
        <h2 id="foryou-title">Carry them with you.</h2>
      </div>
      <div class="card-grid">
        ${[
          { p: key, img: "relief-card", alt: "" },
          { p: neck, img: "necklace-gold", alt: "" },
        ].map(
          ({ p, img, alt }) => html`<a class="product-card" href="#/products/${p.handle}">
            <div class="card-media">${picture(img, { alt, sizes: "(min-width: 1360px) 640px, (min-width: 768px) 46vw, 92vw" })}<span class="card-chip">${conceptChip()}</span></div>
            <div class="card-body">
              <h3>${p.title}</h3>
              <p class="muted">${p.summary}</p>
              <p class="card-price">${p.priceFrom != null ? `${p.priceVaries ? "From " : ""}${money(p.priceFrom)}` : ""}${demo ? html` <span class="demo-label">${STORE.mode.demoLabel}</span>` : ""}</p>
              <span class="text-link" aria-hidden="true">Shop ${p.navLabel}</span>
            </div>
          </a>`
        )}
      </div>
      <p class="tag-line">Shopping for the collar instead? <a class="text-link" href="#/products/portrait-id-tag">See pet ID tags</a></p>
    </div>
  </section>

  <section class="band band-alt" aria-labelledby="faq-title">
    <div class="wrap faq-grid">
      <figure class="faq-photo">${picture("fatty-front", { alt: "Fatty looking straight at the camera", sizes: "(min-width: 1360px) 480px, (min-width: 900px) 36vw, 92vw" })}</figure>
      <div>
        <h2 id="faq-title">Questions</h2>
        ${faq(FAQ.filter(([q]) => !TAG_ONLY.includes(q)))}
      </div>
    </div>
  </section>

  <section class="closing night" aria-labelledby="close-title">
    <div class="closing-copy">
      <h2 id="close-title">Start with a photo you love.</h2>
      ${customizeRelief("Customize Your Keychain")}
    </div>
    ${picture("fatty-sit", { alt: "Fatty sitting upright, paws together, looking at the camera", sizes: "(min-width: 900px) 50vw, 100vw", cls: "closing-photo" })}
  </section>
  </div>`;
}

export const FAQ = [
  ["Is the collar included?", "No. You get the engraved tag and a small split ring to attach it to the collar your pet already wears."],
  ["Will the engraving look exactly like the preview?", "No. The preview shows where your photo and text go on the piece. With Line, your photo is redrawn as a fine-line portrait and laser-engraved flat into the metal in one dark tone, so it reads like a sketch rather than a photo. With Relief, your pet’s face is carved into the metal in shallow 3D."],
  ["What kind of photo works best?", html`One pet, facing the camera, eyes clear and both ears in the frame, in even daylight. See the <a href="#/help/photo-guide">photo guide</a>.`],
  ["Does it work for dark-coated pets?", "Dark areas engrave as solid dark fill, so detail inside a black coat can merge together. A bright, evenly lit photo helps. We’re testing dark coats and long-haired cats and will show real results here before launch."],
  ["Is this an official license tag?", "No. It’s an ID tag with your contact number. It doesn’t replace a city or county license tag, and it isn’t a tracker or a microchip."],
  ["Can the keychain or necklace have a phone number?", "They don’t need one. You can add a name or a short line on the back instead."],
  ["When will my order ship?", html`Processing and shipping times are still being set. They’ll be listed in <a href="#/help/processing-and-shipping">Help</a> before we take orders.`],
];

export function faq(items = FAQ) {
  return html`<div class="faq">${items.map(([q, a]) => html`<details><summary>${q}</summary><div class="faq-a"><p>${a}</p></div></details>`)}</div>`;
}

export function bindHome(root) {
  $$("a[data-tier]", root).forEach((a) =>
    a.addEventListener("click", () => {
      const product = getProduct(a.dataset.handle);
      const draft = getDraft(product.handle);
      draft.design.options = reconcile(product, { ...draft.design.options, tier: a.dataset.tier }, "tier");
      changed(draft);
    })
  );
  $$(".cmp-range", root).forEach((range) => {
    const show = () => {
      const v = Number(range.value);
      range.parentElement.style.setProperty("--x", `${v}%`);
      range.setAttribute("aria-valuetext", v >= 100 ? "Photo only" : v <= 0 ? "Engraving only" : v === 50 ? "Half photo, half engraving" : `${v} percent photo, ${100 - v} percent engraving`);
    };
    range.addEventListener("input", show);
    show();
  });
}
