import { html } from "../lib/dom.js";
import { STORE, TIERS } from "../config/store.js";
import { picture, realChip } from "./media.js";
import { attachDiagram } from "./diagrams.js";
import { photoTips } from "./tips.js";
import { faq } from "./home.js";

const GOOD_SHOTS = [
  { img: "everyday-nap", caption: "Both ears in the frame, eyes clear. Taken with a phone.", alt: "Fatty lying on a cardboard box, both ears and eyes clearly visible" },
  { img: "pair-photo", caption: "Facing the camera, eyes wide open. This photo became the 3D-engraved keychain below.", alt: "Photo of Fatty the cat facing the camera, mouth open and both ears in view" },
];
const FROM_PHOTO = [
  { img: "real-artwork", caption: "The artwork, drawn from the photo above.", alt: "Black-and-white engraving artwork of Fatty in the same pose as the photo" },
  { img: "real-piece-close", caption: "The finished keychain.", alt: "Close view of the finished 3D-engraved keychain showing the engraved eyes, whiskers and fur", chip: realChip("Real piece · 3D engraved") },
];
const HARD_SHOTS = [
  { img: "guide-flash", caption: "Flash: the eyes shine and the fur turns pale.", alt: "Fatty close up with green flash glare in the eyes" },
  { img: "guide-crop", caption: "Too close: the ears are cut off.", alt: "Fatty so close to the camera that the ears are out of the frame" },
  { img: "guide-above", caption: "From above: the face is hidden.", alt: "Fatty seen from above, showing only the back of the head" },
];
const shots = (list) => html`<ul class="guide-shots">${list.map((g) => html`<li><figure class="${g.img === "real-artwork" ? "is-drawing" : ""}">${picture(g.img, { alt: g.alt, sizes: "(min-width: 600px) 270px, 45vw" })}${g.chip ? html`<span class="card-chip">${g.chip}</span>` : ""}<figcaption>${g.caption}</figcaption></figure></li>`)}</ul>`;

const PENDING = html`<span class="pending">To be confirmed before launch</span>`;

/** Free on every piece, as long as every engraving style ships free (STORE.shipping). */
function shippingCost() {
  return Object.keys(TIERS).every((id) => STORE.shipping.freeTiers.includes(id)) ? "Free on every piece" : PENDING;
}

export function renderHow() {
  const steps = [
    ["Choose your style", "3D engraved or flat engraved, then the finish. Necklaces are always 3D engraved, so there you choose the chain length. On a 3D-engraved tag, choose whether it shows your pet or the two of you."],
    ["Add a photo", "From your phone’s library, your camera or your computer. Position the face inside the dashed line."],
    ["Personalize", "Add a name or a short line. On tags, your phone number goes on the back. We show whether each line fits."],
    ["Review both sides", "Flip the preview, check every letter and digit, and confirm. Then add it to your bag."],
  ];
  return html`<div class="how">
    <div class="wrap page-head">
      <p class="eyebrow">How it works</p>
      <h1 tabindex="-1">How your pet’s photo becomes an engraving.</h1>
      <p class="lede">Choose a piece. Add a photo. Personalize it. Order it, then approve the artwork. Only then do we laser-engrave it.</p>
    </div>
    <div class="wrap">
    <ol class="order-steps">${steps.map(([t, d]) => html`<li><h2>${t}</h2><p>${d}</p></li>`)}</ol>
    </div>
    <section class="band band-alt" aria-labelledby="pre-h"><div class="wrap split">
      <div class="split-copy">
        <h2 id="pre-h">The preview shows placement, not the final engraving.</h2>
        <p>While you customize, you see your own photo and text placed on the piece. With 3D engraving, your pet’s face is cut deep into the metal, so it stands up. With flat engraving, your photo is redrawn as a fine-line portrait and laser-engraved flat in one dark tone, so it reads like a sketch rather than a photo.</p>
        <p>This is a finished 3D-engraved keychain, made from a photo of Fatty. <a href="#/help/photo-guide">See the photo it started from.</a></p>
      </div>
      <figure class="pe-figure">${picture("real-piece", { alt: "Finished 3D-engraved keychain held in a hand, engraved with the face of Fatty the cat, mouth open", sizes: "(min-width: 900px) 46vw, 92vw" })}<figcaption>${realChip("Real piece · 3D engraved")}</figcaption></figure>
    </div></section>
    <section class="band" aria-labelledby="after-h"><div class="wrap after-grid">
      <h2 id="after-h">After you order.</h2>
      <dl class="spec">
        <div><dt>Approve your artwork</dt><dd>We draw the engraving artwork from your photo and show it to you. Nothing is engraved until you approve it.</dd></div>
        <div><dt>One of one</dt><dd>${STORE.promises.onePiece} ${STORE.promises.deletion}</dd></div>
        <div><dt>Timing</dt><dd>${STORE.promises.timing}</dd></div>
        <div><dt>Shipping cost</dt><dd>${shippingCost()}</dd></div>
        <div><dt>Where we ship</dt><dd>${STORE.promises.region}</dd></div>
        <div><dt>If we make a mistake</dt><dd>${STORE.promises.mistake}</dd></div>
        <div><dt>If it arrives damaged</dt><dd>${STORE.promises.damaged}</dd></div>
        <div><dt>If you change your mind</dt><dd>${STORE.promises.cancel}</dd></div>
      </dl>
    </div></section>
    <div class="wrap page-actions">
      <a class="btn btn-primary" href="#/products/portrait-keychain/customize/finish">Customize Your Keychain</a>
      <a class="more" href="#/help">Get help</a>
    </div>
  </div>`;
}

export const HELP_SECTIONS = ["photo-guide", "size-and-attaching", "processing-and-shipping", "changes-and-returns", "privacy", "contact"];

export function renderHelp() {
  const p = STORE.policies;
  return html`<div class="wrap help">
    <div class="page-head"><h1 tabindex="-1">Help</h1></div>
    <div class="help-grid">
    <nav class="help-toc" aria-label="Help topics">
      <ul>
        <li><a href="#/help/photo-guide">Photo guide</a></li>
        <li><a href="#/help/size-and-attaching">Size and attaching</a></li>
        <li><a href="#/help/processing-and-shipping">Processing and shipping</a></li>
        <li><a href="#/help/changes-and-returns">Changes and returns</a></li>
        <li><a href="#/help/privacy">Privacy</a></li>
        <li><a href="#/help/contact">Contact</a></li>
      </ul>
    </nav>
    <div class="help-body">
    <div class="notice notice-warn" role="note">${ICONS.alert}<p><strong>Prototype.</strong> Items marked “To be confirmed before launch” are still open. This store is not operating yet.</p></div>

    <section id="photo-guide" class="help-sec" aria-labelledby="h-photo" tabindex="-1">
      <h2 id="h-photo">The best photo for a pet portrait engraving.</h2>
      <p class="lede">Use one clear photo of one dog or cat, facing the camera. Look for sharp eyes, both ears in the frame and even daylight.</p>
      ${photoTips(3)}
      <h3>You and your pet on one tag</h3>
      <p>The 3D-engraved tag can show the two of you. For that, use one photo with both of you in it: close together, both faces clear, nothing in front of them. The background doesn’t matter, because we leave it out when we draw your artwork.</p>
      <h3>Works well</h3>
      ${shots(GOOD_SHOTS)}
      <h3>From that photo to the keychain</h3>
      ${shots(FROM_PHOTO)}
      <h3>Hard to engrave</h3>
      ${shots(HARD_SHOTS)}
      <h3>Formats</h3>
      <p>${STORE.photo.acceptedLabel}, up to ${Math.round(STORE.photo.maxBytes / 1024 / 1024)}&nbsp;MB. HEIC photos from an iPhone usually convert to JPEG on their own when you pick them from the Photos library in Safari. If one won’t open, export it as JPEG first: on a Mac, open it in Preview and choose File › Export.</p>
      <h3>Dark coats and long-haired pets</h3>
      <p>A one-tone engraving relies on contrast. For black, dark brindle or very fluffy pets, take the photo in bright, even daylight and fill the frame with the face. The customizer preview shows your photo without its colors, so you can check whether the eyes and ears still stand out.</p>
      <h3>Photos you have the right to use</h3>
      <p>Use a photo you took, or one you have permission to use.</p>
    </section>

    <section id="size-and-attaching" class="help-sec" aria-labelledby="h-size" tabindex="-1">
      <h2 id="h-size">Sizes, and how to attach a pet tag.</h2>
      <p class="lede">A pet tag goes on the metal ring of the collar, using the split ring included. The collar is not included.</p>
      <dl class="spec">
        <div><dt>Portrait Keychain</dt><dd>Round. 3D engraved comes in 1, 1.2 or 1.4&nbsp;in (25, 30 or 35&nbsp;mm) and has a loop on top. Flat engraved is about 1.4&nbsp;in (35&nbsp;mm). On a key ring about 1.2&nbsp;in (30&nbsp;mm) across.</dd></div>
        <div><dt>Portrait Necklace</dt><dd>Round, about 1&nbsp;in (25&nbsp;mm), 3D engraved. With a loop on top for the chain, which is 16 or&nbsp;18&nbsp;in long.</dd></div>
        <div><dt>Portrait ID Tag</dt><dd>Bone, about 1.5&nbsp;×&nbsp;0.9&nbsp;in (39&nbsp;×&nbsp;24&nbsp;mm). Comes with a small split ring, about 0.5&nbsp;in (12&nbsp;mm) across.</dd></div>
        <div><dt>Materials</dt><dd>${p.materials || PENDING}. Necklace chain: ${p.chainMaterial || PENDING}. Silver tone: ${p.silverTone || PENDING}.</dd></div>
      </dl>
      <p class="small muted">${STORE.sampleSpecNote}</p>
      ${attachDiagram()}
      <p><strong>Collar not included.</strong> The tag attaches to the metal ring of a collar your pet already wears. Check that the split ring is fully closed and the tag hangs freely, and look it over now and then for wear.</p>
    </section>

    <section id="processing-and-shipping" class="help-sec" aria-labelledby="h-ship" tabindex="-1">
      <h2 id="h-ship">Processing and shipping.</h2>
      <p class="lede">${STORE.promises.timing} We ship to the United States only, and every piece ships free.</p>
      <dl class="spec">
        <div><dt>Timing</dt><dd>${STORE.promises.timing}</dd></div>
        <div><dt>Shipping cost</dt><dd>${shippingCost()}</dd></div>
        <div><dt>Shipping methods</dt><dd>${p.shippingMethods || PENDING}</dd></div>
        <div><dt>Where we ship</dt><dd>${STORE.promises.region}</dd></div>
        <div><dt>Our business</dt><dd>${STORE.promises.base}</dd></div>
        <div><dt>Where pieces are made</dt><dd>${p.productionLocation || PENDING}</dd></div>
      </dl>
    </section>

    <section id="changes-and-returns" class="help-sec" aria-labelledby="h-ret" tabindex="-1">
      <h2 id="h-ret">Changes and returns.</h2>
      <p class="lede">${STORE.promises.artwork}</p>
      <dl class="spec">
        <div><dt>If we make a mistake</dt><dd>${STORE.promises.mistake}</dd></div>
        <div><dt>If it arrives damaged</dt><dd>${STORE.promises.damaged}</dd></div>
        <div><dt>If you change your mind</dt><dd>${STORE.promises.cancel}</dd></div>
      </dl>
    </section>

    <section id="privacy" class="help-sec" aria-labelledby="h-priv" tabindex="-1">
      <h2 id="h-priv">Your photo and your privacy.</h2>
      <p><strong>In this prototype:</strong> your photo, name and phone number stay in this browser tab. They aren’t uploaded, saved, or put in web addresses or analytics, and they’re gone when you close or refresh the tab. Location data in the photo is removed when you add it.</p>
      <p><strong>Before launch:</strong> photos for real orders will be stored privately and used for one piece only: yours.</p>
      <dl class="spec">
        <div><dt>How long order photos are kept</dt><dd>${p.photoRetention || PENDING}</dd></div>
        <div><dt>Showing your pet in our marketing</dt><dd>Only with your separate permission.</dd></div>
      </dl>
    </section>

    <section id="contact" class="help-sec" aria-labelledby="h-contact" tabindex="-1">
      <h2 id="h-contact">Contact us.</h2>
      <p>${p.contactEmail ? html`Email <a href="mailto:${p.contactEmail}">${p.contactEmail}</a>.` : html`Contact details: ${PENDING}`}</p>
      ${p.contactEmail ? "" : html`<p>There’s no live inbox for this prototype.</p>`}
    </section>

    <section class="help-sec" aria-labelledby="h-faq">
      <h2 id="h-faq">Questions.</h2>
      ${faq()}
    </section>
    </div></div>
  </div>`;
}

const ICONS = {
  alert: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 10v4.5M12 17v.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
};

export function renderNotFound() {
  return html`<div class="wrap narrow plain"><h1 tabindex="-1">This page doesn’t exist.</h1><p>The link may be out of date.</p>
    <div class="btn-row"><a class="btn btn-primary" href="#/">Go to Home</a><a class="btn btn-secondary" href="#/products/portrait-keychain">Shop Keychains</a></div></div>`;
}
