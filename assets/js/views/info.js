import { html } from "../lib/dom.js";
import { STORE, TIERS } from "../config/store.js";
import { picture, realChip } from "./media.js";
import { attachDiagram } from "./diagrams.js";
import { photoTips } from "./tips.js";
import { faq } from "./home.js";

const GOOD_SHOTS = [
  { img: "everyday-nap", caption: "Both ears in the frame, eyes clear. Taken with a phone.", alt: "Fatty lying on a cardboard box, both ears and eyes clearly visible" },
  { img: "pair-photo", caption: "Facing the camera, eyes wide open. This photo became the Relief keychain below.", alt: "Fatty facing the camera with an open mouth, both eyes and ears clearly visible" },
];
const FROM_PHOTO = [
  { img: "real-artwork", caption: "The artwork, drawn from the photo above.", alt: "Fatty in the same pose as detailed black-and-white engraving artwork" },
  { img: "real-piece-close", caption: "The finished keychain.", alt: "A finished gold-tone Relief keychain with Fatty’s face raised from the metal", chip: realChip("Real piece · Relief") },
];
const HARD_SHOTS = [
  { img: "guide-flash", caption: "Flash: the eyes shine and the fur turns pale.", alt: "Fatty close up with green flash glare in the eyes" },
  { img: "guide-crop", caption: "Too close: the ears are cut off.", alt: "Fatty so close to the camera that the ears are out of the frame" },
  { img: "guide-above", caption: "From above: the face is hidden.", alt: "Fatty seen from above, showing only the back of the head" },
];
const shots = (list) => html`<ul class="guide-shots">${list.map((g) => html`<li><figure class="${g.img === "real-artwork" ? "is-drawing" : ""}">${picture(g.img, { alt: g.alt, sizes: "(min-width: 600px) 270px, 45vw" })}${g.chip ? html`<span class="card-chip">${g.chip}</span>` : ""}<figcaption>${g.caption}</figcaption></figure></li>`)}</ul>`;

const PENDING = html`<span class="pending">To be confirmed before launch</span>`;

/** Free for some engraving styles (STORE.shipping), open for the rest. */
function shippingCost() {
  const names = (free) => Object.entries(TIERS).filter(([id]) => STORE.shipping.freeTiers.includes(id) === free).map(([, t]) => t.name).join(", ");
  return html`${names(true)}: free shipping. ${names(false)}: ${PENDING}`;
}

export function renderHow() {
  const steps = [
    ["Choose your style", "Deep Relief or fine Line, then the finish. For necklaces, the chain length too."],
    ["Add a photo", "From your phone’s library, your camera or your computer. Position the face inside the engraving circle."],
    ["Personalize", "Add a name or a short line. On tags, your phone number goes on the back. We show whether each line fits."],
    ["Review both sides", "Flip the preview, check every letter and digit, and confirm. Then add it to your bag."],
  ];
  return html`<div class="wrap how">
    <p class="eyebrow">How it works</p>
    <h1 tabindex="-1">From one photo to a finished piece.</h1>
    <ol class="how-steps">
      ${steps.map(([t, d], i) => html`<li><span class="step-n big">${i + 1}</span><div><h2>${t}</h2><p>${d}</p></div></li>`)}
    </ol>
    <div class="split how-split">
      <div class="split-copy">
        <h2>The preview shows placement, not the final engraving.</h2>
        <p>While you customize, you see your own photo and text placed on the piece. With Relief, your pet’s face is laser-engraved deep into the metal, so it stands up in 3D. With Line, your photo is redrawn as a fine-line portrait and laser-engraved flat in one dark tone, so it reads like a sketch rather than a photo.</p>
        <p>This is a finished Relief keychain, made from a photo of Fatty. <a href="#/help/photo-guide">See the photo it started from.</a></p>
      </div>
      <figure class="pe-figure">${picture("real-piece", { alt: "A finished gold-tone Relief keychain held in a hand. Fatty’s face with an open mouth is raised from the metal.", sizes: "(min-width: 1024px) 480px, 92vw" })}<figcaption>${realChip("Real piece · Relief")}</figcaption></figure>
    </div>
    <section class="detail-card" aria-labelledby="after-h">
      <h2 id="after-h">After you order</h2>
      <dl class="spec">
        <div><dt>Processing time</dt><dd>${STORE.policies.processingTime || PENDING}</dd></div>
        <div><dt>Shipping cost</dt><dd>${shippingCost()}</dd></div>
        <div><dt>Changes to your design</dt><dd>${STORE.policies.changesWindow || PENDING}</dd></div>
      </dl>
    </section>
    <div class="page-actions">
      <a class="btn btn-primary" href="#/products/portrait-keychain/customize/finish">Customize Your Keychain</a>
      <a class="btn btn-secondary" href="#/help">Help</a>
    </div>
  </div>`;
}

export const HELP_SECTIONS = ["photo-guide", "size-and-attaching", "processing-and-shipping", "changes-and-returns", "privacy", "contact"];

export function renderHelp() {
  const p = STORE.policies;
  return html`<div class="wrap help">
    <h1 tabindex="-1">Help</h1>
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
    <div class="notice notice-warn" role="note">${ICONS.alert}<p><strong>Prototype.</strong> Items marked “To be confirmed before launch” are open decisions. Nothing here is an offer or a policy yet.</p></div>

    <section id="photo-guide" class="help-sec" aria-labelledby="h-photo" tabindex="-1">
      <h2 id="h-photo">Photo guide</h2>
      ${photoTips(3)}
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
      <h2 id="h-size">Size and attaching</h2>
      <dl class="spec">
        <div><dt>Portrait Keychain</dt><dd>Round, about 32&nbsp;mm, on a key ring about 30&nbsp;mm across. Relief has a loop on top.</dd></div>
        <div><dt>Portrait Necklace</dt><dd>Round pendant, about 19&nbsp;mm. Chain 16, 18 or&nbsp;20&nbsp;in.</dd></div>
        <div><dt>Portrait ID Tag</dt><dd>Bone, about 39&nbsp;×&nbsp;24&nbsp;mm. Comes with a small split ring, about 12&nbsp;mm across.</dd></div>
        <div><dt>Materials</dt><dd>${p.materials || PENDING}</dd></div>
      </dl>
      <p class="small muted">${STORE.sampleSpecNote}</p>
      ${attachDiagram()}
      <p><strong>Collar not included.</strong> The tag attaches to the metal ring of a collar your pet already wears. Check that the split ring is fully closed and the tag hangs freely, and look it over now and then for wear.</p>
    </section>

    <section id="processing-and-shipping" class="help-sec" aria-labelledby="h-ship" tabindex="-1">
      <h2 id="h-ship">Processing and shipping</h2>
      <dl class="spec">
        <div><dt>Processing time</dt><dd>${p.processingTime || PENDING}</dd></div>
        <div><dt>Shipping cost</dt><dd>${shippingCost()}</dd></div>
        <div><dt>Shipping methods</dt><dd>${p.shippingMethods || PENDING}</dd></div>
        <div><dt>Where we ship</dt><dd>${p.shippingRegions || PENDING}</dd></div>
        <div><dt>Where pieces are made</dt><dd>${p.productionLocation || PENDING}</dd></div>
      </dl>
    </section>

    <section id="changes-and-returns" class="help-sec" aria-labelledby="h-ret" tabindex="-1">
      <h2 id="h-ret">Changes and returns</h2>
      <p>Each piece is engraved from your design, so changes are only possible before engraving starts.</p>
      <dl class="spec">
        <div><dt>How long you can change a design</dt><dd>${p.changesWindow || PENDING}</dd></div>
        <div><dt>Returns and remakes for custom items</dt><dd>${p.returnsForCustomItems || PENDING}</dd></div>
      </dl>
    </section>

    <section id="privacy" class="help-sec" aria-labelledby="h-priv" tabindex="-1">
      <h2 id="h-priv">Privacy</h2>
      <p><strong>In this prototype:</strong> your photo, name and phone number stay in this browser tab. They aren’t uploaded, saved, or put in web addresses or analytics, and they’re gone when you close or refresh the tab. Location data in the photo is removed when you add it.</p>
      <p><strong>Before launch:</strong> photos for real orders will be stored privately and used only to make your order.</p>
      <dl class="spec">
        <div><dt>How long order photos are kept</dt><dd>${p.photoRetention || PENDING}</dd></div>
        <div><dt>Showing your pet in our marketing</dt><dd>Only with your separate permission.</dd></div>
      </dl>
    </section>

    <section id="contact" class="help-sec" aria-labelledby="h-contact" tabindex="-1">
      <h2 id="h-contact">Contact</h2>
      <p>${p.contactEmail ? html`Email <a href="mailto:${p.contactEmail}">${p.contactEmail}</a>.` : html`Contact details: ${PENDING}`}</p>
      ${p.contactEmail ? "" : html`<p>There’s no live inbox for this prototype.</p>`}
    </section>

    <section class="help-sec" aria-labelledby="h-faq">
      <h2 id="h-faq">Questions</h2>
      ${faq()}
    </section>
  </div>`;
}

const ICONS = {
  alert: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 10v4.5M12 17v.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
};

export function renderNotFound() {
  return html`<div class="wrap narrow plain"><h1 tabindex="-1">This page doesn’t exist.</h1><p>The link may be out of date.</p>
    <div class="btn-row"><a class="btn btn-primary" href="#/">Go to Home</a><a class="btn btn-secondary" href="#/products/portrait-keychain">Shop Keychains</a></div></div>`;
}
