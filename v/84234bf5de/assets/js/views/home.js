import { html, $$ } from "../lib/dom.js";
import { picture, hasPicture, realChip, priceLine } from "./media.js";
import { getProduct, tierPrice } from "../api/catalog.js";
import { STORE, TIERS } from "../config/store.js";
import { money } from "../lib/format.js";
import { getDraft, setOption } from "../state.js";
import { bindScenes, clearPoster, FILM, filmFile, filmWords, TRIO } from "./scenes.js";

/** Turn the customizer’s preview to its front or back. */
export function setFlip(flip, side) {
  if (!flip) return;
  flip.dataset.side = side;
  flip.querySelector(".face-front")?.setAttribute("aria-hidden", String(side !== "front"));
  flip.querySelector(".face-back")?.setAttribute("aria-hidden", String(side !== "back"));
}

/** Link with an engraving style already chosen, and what is on the front of the tag. The choice stays in memory, never in the address (see bindHome). */
const tierLink = (handle, tier, text, { cls = "more", to = "", who } = {}) => html`<a class="${cls}" href="#/products/${handle}${to}" data-handle="${handle}" data-tier="${tier}" ${who ? html`data-who="${who}"` : ""}>${text}</a>`;
const customizeRelief = (text) => tierLink("portrait-keychain", "relief", text, { cls: "btn btn-primary", to: "/customize/finish" });

/** "$50" for $50.00, as the film writes it. */
const short = (cents) => money(cents).replace(/\.00$/, "");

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

/** Photos of finished keychains. `Customer photo`: taken by its buyer, used with permission. */
const WALL = [
  ["real-relief-keychain-tabby", "Customer photo · 3D engraved", "Finished 3D-engraved keychain engraved with a tabby cat, whiskers and collar standing up from the metal"],
  ["real-relief-keychain-with-dog", "Customer photo · 3D engraved", "Finished 3D-engraved keychain held up beside the black-and-white dog engraved on it"],
  ["real-relief-keychain-cat", "Customer photo · 3D engraved", "Finished gold-tone 3D-engraved keychain engraved with a cat looking up"],
  ["real-relief-keychain-spitz", "Customer photo · 3D engraved", "Finished 3D-engraved keychain in a hand, engraved with a smiling fluffy dog"],
  ["real-line-keychain-collie", "Real piece · Flat engraved", "Finished flat-engraved keychain in gold tone, engraved with a black-and-white dog in dark lines"],
  ["real-relief-keychain-terrier", "Customer photo · 3D engraved", "Finished 3D-engraved keychain with its ring on brown leather, engraved with a dog with folded ears"],
];

/** Who wears what: the round pieces are for a person and show the pet, the bone is for the pet and shows the two of them, with the phone number on the
    back. Three photos, so each still makes one piece. Where a piece is worn, its name and its own price come from the list the film reads too (TRIO).
    `zoom`: the picture this much larger, around this point. The pendant (25 mm) stays smaller than the keychain (35 mm), and its chain comes from
    the upper edge. */
const WORN = {
  "portrait-keychain": { img: "relief-keys", zoom: [0.95, "100% 75%"], alt: "Render of a round 3D-engraved keychain on a ring with a key, engraved with the face of Fatty the cat, mouth open", more: "Your pet’s face rises from the metal.", link: "See the 3D-engraved keychain" },
  "portrait-id-tag": { img: "tag-collar-duo", zoom: [1, "50% 50%"], alt: "Render of a bone-shaped 3D-engraved tag hanging from a red collar, engraved with an owner holding their cat, and the name Fatty", more: "The two of you on the front. Your phone number on the back.", link: "See pet ID tags" },
  "portrait-necklace": { img: "necklace-relief", zoom: [0.85, "50% 0%"], alt: "Render of a round 3D-engraved pendant on a fine metal chain, with the raised portrait of a cat looking to the side", more: "Your pet’s face rises from a small round pendant.", link: "See the necklace" },
};

const STEPS = [
  ["Pick your piece.", "Start with the 3D-engraved keychain, or choose a necklace or pet ID tag."],
  ["Add one clear photo.", "Eyes clear, both ears in the frame. Then see your photo and your words laid out on the piece."],
  ["Approve your artwork.", "After you order, we draw the artwork from your photo. Nothing is engraved until you approve it."],
  ["We laser-engrave it.", STORE.promises.timing],
];

export function renderHome() {
  const key = getProduct("portrait-keychain");
  const neck = getProduct("portrait-necklace");
  const relief = tierPrice(key, "relief");
  return html`<div class="home">
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-grid">
      <div class="hero-copy">
        <div class="hero-say">
          <p class="eyebrow">Custom dog and cat portraits</p>
          <h1 id="hero-title" tabindex="-1"><span>One of one.</span> <span>Just like them.</span></h1>
        </div>
        <div class="hero-buy">
          <p class="lede">Your dog or cat, laser-engraved deep into a gold-tone keychain. Each photo makes one piece, so yours is the only one in the world.</p>
          ${priceLine(relief, "relief")}
          <div class="cta-row">
            ${customizeRelief("Customize Your Keychain")}
            <a class="more" href="#film" data-watch>Watch the film</a>
          </div>
        </div>
      </div>
      <figure class="hero-piece" data-spin>
        ${picture("relief-hero", { alt: "Render of a round gold-tone keychain with a cat’s face engraved in deep relief inside a raised rim", sizes: "(min-width: 1024px) 660px, 84vw", eager: true })}
        <canvas aria-hidden="true"></canvas>
        <button class="spin-toggle" type="button" data-spin-toggle hidden>Pause</button>
      </figure>
    </div>
  </section>

  <section class="band one" aria-labelledby="one-title">
    <div class="wrap one-grid">
      ${hasPicture("mascot") ? html`<figure class="one-mascot">${picture("mascot", { alt: "Illustration of Fatty the cat in a denim apron, holding a small hammer and a medal at an anvil", sizes: "(min-width: 900px) 500px, 80vw" })}<figcaption class="disclosure">Fatty, our shop cat.</figcaption></figure>` : ""}
      <div>
        <div class="section-head">
          <h2 id="one-title">One photo. One piece.</h2>
          <p>There’s only one of your pet. There’s only one of this, too.</p>
        </div>
        <ul class="one-list">${ONE.map(([t, d]) => html`<li><h3>${t}</h3><p>${d}</p></li>`)}</ul>
      </div>
    </div>
  </section>

  <section class="band film" id="film" aria-labelledby="film-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="film-title">${STORE.brand.name} in ${FILM.seconds} seconds.</h2>
        <p>What we make, how it works and what it costs.</p>
      </div>
      <figure data-film>
        <div class="film-frame">
          <picture>
            <source type="image/webp" media="${FILM.wideFrom}" srcset="${filmFile("cover-wide-800.webp")} 800w, ${filmFile("cover-wide-1600.webp")} 1600w" sizes="(min-width: 1440px) 1360px, 94vw">
            <img src="${filmFile("cover-tall-720.webp")}" width="720" height="1280" alt="" loading="lazy" decoding="async">
          </picture>
          <video controls playsinline preload="none" poster="${clearPoster(16, 9)}" aria-label="Film, ${FILM.seconds} seconds, music and no speech. A cat’s photo becomes a round engraved keychain. Then a keychain on a key, a bone-shaped tag on a collar and a necklace. It says: ${filmWords((x) => short(tierPrice(getProduct(x.handle), x.tier))).join(" ")}">
            <source src="${filmFile("film-wide.mp4")}" type="video/mp4" media="${FILM.wideFrom}">
            <source src="${filmFile("film-tall.mp4")}" type="video/mp4">
          </video>
        </div>
        <figcaption><button class="more" type="button" data-film-sound hidden>Play with sound</button></figcaption>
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
          <div class="real-frame">${picture("real-piece", { alt: "Finished 3D-engraved keychain held in a hand, engraved with the face of Fatty the cat, mouth open", sizes: "(min-width: 1440px) 670px, (min-width: 768px) 48vw, 100vw" })}</div>
          <figcaption><strong>The finished keychain.</strong> ${realChip("Real piece · 3D engraved")}</figcaption>
        </figure>
      </div>
      <p class="path-more"><a class="more" href="#/help/photo-guide">Choose a good photo</a>${tierLink("portrait-keychain", "relief", "See the 3D-engraved keychain")}</p>
    </div>
  </section>

  <section class="depth" aria-labelledby="depth-title">
    <div class="wrap section-head">
      <h2 id="depth-title">Real pieces. Real pets.</h2>
      <p>Photos of finished keychains, taken by us and by the people who carry them.</p>
    </div>
    <ul class="wrap real-wall">${WALL.map(([img, chip, alt]) => html`<li><figure>
      <div class="real-frame">${picture(img, { alt, sizes: "(min-width: 1440px) 440px, (min-width: 768px) 31vw, 46vw" })}</div>
      <figcaption>${realChip(chip)}</figcaption>
    </figure></li>`)}</ul>
    <ul class="wrap facts">${DEPTH.map(([t, d]) => html`<li><h3>${t}</h3><p>${d}</p></li>`)}</ul>
  </section>

  <section class="band both" aria-labelledby="both-title">
    <div class="wrap">
      <div class="section-head">
        <h2 id="both-title"><span>For you.</span> <span>And for your pet.</span></h2>
        <p>The keychain and the necklace show your pet. The tag shows the two of you. Each piece is made from its own photo.</p>
      </div>
      <ul class="both-grid">${TRIO.map(wornCard)}</ul>
    </div>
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
        ${piece({ product: key, tier: "relief", img: "real-piece", chip: "Real piece · 3D engraved", title: "3D-Engraved Keychain", text: "Our deepest engraving. The face rises from the metal in an aged gold tone.", cta: "Shop 3D-Engraved Keychains", big: true })}
        ${piece({ product: key, tier: "line", img: "real-line-keychain-poodle", chip: "Real piece · Flat engraved", title: "Flat-Engraved Keychain", text: "Your pet in fine, flat lines, in one dark tone. Gold or silver tone.", cta: "Shop Flat-Engraved Keychains" })}
        ${piece({ product: neck, tier: "relief", img: "necklace-relief", title: "Portrait Necklace", text: "A round pendant in deep relief, on a fine metal chain.", cta: "Shop Necklaces" })}
      </div>
      <p class="tag-line">Shopping for the collar instead? <a class="more" href="#/products/portrait-id-tag">See pet ID tags</a></p>
    </div>
  </section>

  <section class="band notes" aria-label="Gifts and memorials">
    <div class="wrap notes-grid">
      <div>
        <h2>A gift for a dog or cat person.</h2>
        <p>For a birthday, for Christmas, for a new puppy or kitten. You need one clear picture of the face, and permission to use it. You approve the artwork yourself, so it stays a surprise.</p>
        ${tierLink("portrait-keychain", "relief", "See the keychain")}
      </div>
      <div>
        <h2>In memory of a pet you miss.</h2>
        <p>A photo you already have can be enough. Pick the one that shows the face most clearly. The back of a keychain or a necklace has room for a name and a date.</p>
        <a class="more" href="#/products/portrait-necklace">See the necklace</a>
      </div>
    </div>
  </section>

  <section class="band faq-band" aria-labelledby="faq-title">
    <div class="wrap faq-grid">
      <h2 id="faq-title">Before you order.</h2>
      ${faq(questions(12, 9, 1, 13, 2, 3, 4, 5, 6, 10, 11))}
    </div>
  </section>

  <section class="closing" aria-labelledby="close-title">
    <div class="closing-grid">
      <div class="closing-copy">
        <h2 id="close-title">Got a photo of that face?</h2>
        <p class="lede">Put it on the keys you carry every day.</p>
        ${priceLine(relief, "relief")}
        ${customizeRelief("Customize Your Keychain")}
      </div>
      <figure class="closing-photo"><div class="real-frame">${picture("real-piece-close", { alt: "Close view of the finished 3D-engraved keychain showing the engraved eyes, whiskers and fur", sizes: "(min-width: 900px) 500px, 88vw" })}</div><figcaption>${realChip("Real piece · 3D engraved")}</figcaption></figure>
    </div>
  </section>
  </div>`;
}

/** One of the three in “For you. And for your pet.”: a picture, where it is worn, and under it its own name and its own price. Nobody adds them up. */
function wornCard({ handle, tier, name, worn, who, note }) {
  const { img, zoom: [k, at], alt, more, link } = WORN[handle];
  return html`<li>
        <figure class="is-cut" style="--zoom:${k};--at:${at}">${picture(img, { alt, sizes: `(min-width: 1440px) ${Math.round(440 * k)}px, (min-width: 900px) ${Math.round(31 * k)}vw, (min-width: 640px) ${Math.round(46 * k)}vw, ${Math.round(92 * k)}vw` })}${note ? html`<figcaption><span class="chip">${note}</span></figcaption>` : ""}</figure>
        <div>
          <h3>${worn}</h3>
          <p>${more}</p>
          <p class="both-name">${name} · ${TIERS[tier].name}</p>
          ${priceLine(tierPrice(getProduct(handle), tier), tier)}
          ${tierLink(handle, tier, link, { who })}
        </div>
      </li>`;
}

/** One product. The whole tile is a link that opens the product with this engraving style chosen. `chip`: the label of a real photo. */
function piece({ product, tier, img, chip, title, text, cta, big = false }) {
  return html`<a class="product-card ${big ? "is-big" : ""}" href="#/products/${product.handle}" data-handle="${product.handle}" data-tier="${tier}">
    <div class="card-body">
      <h3>${title}</h3>
      <p>${text}</p>
      ${priceLine(tierPrice(product, tier), tier)}
      <span class="more" aria-hidden="true">${cta}</span>
      ${chip ? html`<p class="card-chip">${realChip(chip)}</p>` : ""}
    </div>
    <div class="card-media ${chip ? "is-photo" : ""}">${picture(img, { alt: "", sizes: big ? "(min-width: 900px) 640px, 92vw" : "(min-width: 1440px) 660px, (min-width: 900px) 48vw, 92vw" })}</div>
  </a>`;
}

/** The questions in the order of the copy deck. Number 8 is only for the tag page and Help. 9 to 11 were added when the owner decided the policies, 12 with “one photo, one piece”.
    13 is the one place that says which pictures are renders: the owner doesn't want it under every picture (2026-12-25), so it stands on every page that shows some. */
export const FAQ = [
  ["Will the engraving look exactly like the preview?", "No. The preview only shows where your photo and words go. After you order, we draw the artwork and you approve it. 3D engraving is cut deep, so the face stands up from the metal. Flat engraving is a fine-line portrait in one dark tone, more like a sketch than a photo."],
  ["What photo works best?", html`One dog or cat, facing the camera, with clear eyes and both ears in the frame. For a tag with both of you, one photo that shows you and your pet close together. Even daylight helps. A phone photo is fine. Use the original, not a screenshot. See the <a href="#/help/photo-guide">photo guide</a>.`],
  ["Does it work for black or dark-coated pets?", "It is harder. Dark areas can merge, so detail inside a black coat may be lost. Use a bright, evenly lit photo and check that the eyes and ears stand out in the preview. We don’t have dark-coat samples to show yet."],
  ["What is the difference between 3D engraved and flat engraved?", "3D engraved is cut deep, so the face stands up from the metal. It comes in an aged gold tone. Flat engraved is drawn in fine, dark lines, in gold or silver tone, and costs less. Necklaces are always 3D engraved."],
  ["How big are the pieces?", html`The 3D-engraved keychain comes in 1, 1.2 or 1.4&nbsp;in (25, 30 or 35&nbsp;mm) across, and the flat-engraved keychain is about 1.4&nbsp;in (35&nbsp;mm). A US quarter is just under 1&nbsp;in. The pendant is about 1&nbsp;in (25&nbsp;mm). The bone tag is about 1.5&nbsp;×&nbsp;0.9&nbsp;in (39&nbsp;×&nbsp;24&nbsp;mm). These are sample specs, and final sizes will be confirmed before launch.`],
  ["Is shipping free?", "Yes, on every piece, 3D engraved or flat engraved. We ship to the United States only."],
  ["Can I add a name or a message?", "Yes. Keychains and necklaces have room for up to two short lines on the back. The flat-engraved keychain can also carry a name on the front, and so can every pet tag."],
  ["Does the tag replace a license or a microchip?", "No. It is an ID tag with your contact number. It does not replace a city or county license tag, and it is not a tracker or a microchip. The collar is not included."],
  ["Do I see the artwork before you engrave it?", "Yes. After you order, we draw the engraving artwork from your photo and show it to you. We engrave it only once you approve it."],
  ["How long does it take?", STORE.promises.timing],
  ["What if something goes wrong, or I change my mind?", `${STORE.promises.mistake} ${STORE.promises.damaged} ${STORE.promises.cancel}`],
  ["Why only one piece from each photo?", `So yours is the only one. ${STORE.promises.onePiece} ${STORE.promises.deletion} Want a second piece? Choose a different photo.`],
  ["Are the pictures photos of real pieces?", "Product pictures are 3D renderings unless marked as a real piece. “Real piece” is our own photo of a finished keychain, “Customer photo” is one taken by its buyer. The tag and the necklace are shown as renderings only, and thickness and depth in the 3D view are approximate."],
];
export const questions = (...numbers) => numbers.map((n) => FAQ[n - 1]);

export function faq(items = FAQ) {
  return html`<div class="faq">${items.map(([q, a]) => html`<details><summary>${q}</summary><div class="faq-a"><p>${a}</p></div></details>`)}</div>`;
}

export function bindHome(root) {
  $$("a[data-tier]", root).forEach((a) =>
    a.addEventListener("click", () => {
      const product = getProduct(a.dataset.handle);
      const draft = getDraft(product.handle);
      setOption(draft, product, "tier", a.dataset.tier);
      if (a.dataset.who) setOption(draft, product, "who", a.dataset.who);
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
