import { html, $$, $ } from "../lib/dom.js";
import { picture, fillFinish, realChip, priceLine, shipChip } from "./media.js";
import { getProduct, optionState, findVariant, tierPrice, sizeOf, valuesFor } from "../api/catalog.js";
import { measure, money } from "../lib/format.js";
import { STORE, AXES, TIERS } from "../config/store.js";
import { getDraft, setOption } from "../state.js";
import { sizeDiagram, attachDiagram, chainDiagram } from "./diagrams.js";
import { track } from "../lib/track.js";
import { faq, questions } from "./home.js";
import { open3d, LIMIT } from "./view3d.js";

const VERB = { "portrait-id-tag": "Customize Your Tag", "portrait-keychain": "Customize Your Keychain", "portrait-necklace": "Customize Your Necklace" };
export const ctaLabel = (handle) => VERB[handle];

/** Price on the card of an engraving style, so the two can be compared before one is picked. */
function tierPriceLine(product, tier) {
  const cents = tierPrice(product, tier);
  return cents == null ? "" : html`<span class="tier-price">${money(cents)}${shipChip(tier)}</span>`;
}

export function optionPickers(product, options, { name = "opt" } = {}) {
  const groups = (product.axes || []).map((key) => {
    const axis = AXES[key];
    const values = valuesFor(product, options, key);
    if (values.length <= 1 && key !== "tier") return "";
    const states = values.map((v) => ({ v, st: optionState(product, options, key, v.id) }));
    const current = values.find((v) => v.id === options[key]);
    const control = (v, st, body) => html`<label class="${axis.style === "cards" ? "tier-card" : axis.style === "swatches" ? "swatch" : "choice"} ${st.available ? "" : "is-unavailable"}">
        <input type="radio" name="${name}-${key}" value="${v.id}" ${options[key] === v.id ? "checked" : ""} ${st.available ? "" : "disabled"} data-opt="${key}" ${st.available ? "" : html`aria-describedby="${name}-${key}-${v.id}-why"`}>
        ${body}
      </label>`;
    return html`<fieldset class="opt-group">
      <legend>${axis.label} <span class="legend-value">${measure(current?.name || "")}</span></legend>
      <div class="${axis.style === "cards" ? "tier-cards" : axis.style === "swatches" ? "swatches" : key === "size" ? "chips chips-even" : "chips"}">
        ${states.map(({ v, st }) =>
          control(
            v,
            st,
            axis.style === "cards"
              ? html`<span class="tier-name">${v.name}</span><span class="tier-title">${v.title}</span>${st.available ? tierPriceLine(product, v.id) : ""}`
              : axis.style === "swatches"
                ? html`<span class="swatch-dot" style="background:${v.swatch}" aria-hidden="true"></span><span class="swatch-name">${v.name}</span>`
                : key === "size"
                  ? html`<span>${measure(v.name.replace(/ \(.*/, ""))}</span> <span class="choice-sub">${measure(v.name.match(/\((.*)\)/)[1])}</span>`
                  : html`<span>${v.name}</span>`
          )
        )}
      </div>
      ${(key === "tier" && current?.description) || (key === "who" && current?.note) ? html`<p class="opt-note">${current.description || current.note}</p>` : ""}
      ${key === "size" ? html`<p class="opt-note">Pictures show the 1.4&nbsp;in size. Larger sizes show finer detail.</p>` : ""}
      ${states.filter(({ st }) => !st.available).map(({ v, st }) => html`<p class="opt-note" id="${name}-${key}-${v.id}-why">${v.name}: ${st.reason}</p>`)}
    </fieldset>`;
  });
  if (valuesFor(product, options, "size").length > 1) return html`${groups}`; // the choice says the size
  return html`${groups}
  <p class="opt-static"><span class="opt-k">Shape</span> ${measure(sizeOf(product, options).label)}</p>`;
}

/** The price of what is selected, with free shipping and the demo label where they belong. */
const selectedPrice = (product, options) => priceLine(findVariant(product, options)?.price ?? product.priceFrom, options.tier, { demo: true });

/** The words of a page for what is selected: for the tag with both of them if there are any, otherwise for the engraving style. */
const wordsFor = (words, options) => words[options.who] || words[options.tier];

/** Everything below the options, piece by piece. The words follow what is selected. */
const MORE = {
  "portrait-keychain": {
    under: "See the layout of both sides before anything goes in your bag.",
    sides: "Their face in front. Your words behind.",
    says: { relief: "The portrait fills the front, up to the raised rim. Add a name, a date or a short phrase on the back.", line: "The portrait sits on the front, with room for a name below. Add up to two short lines on the back." },
    front: { relief: "disc-relief-gold-front", line: "disc-{finish}-front" },
    back: { relief: "disc-relief-gold-back", line: "disc-{finish}-back" },
    backSays: "engraved with “Fatty” and “Home by six”",
    size: ["Small enough to carry. Big enough to see.", (s) => html`The disc is about ${measure(s.name)} across. A US quarter is just under 1&nbsp;in. It hangs from a small connector ring on a key ring about 1.2&nbsp;in (30&nbsp;mm) across.`],
    photos: ["One good photo is enough.", ["One dog or cat, facing the camera", "Eyes clear, both ears in the frame", "Even daylight, no harsh shadows", "The original photo, not a screenshot"]],
    asked: [9, 1, 13, 2, 3, 4, 5, 6, 7],
  },
  "portrait-necklace": {
    under: "See the layout of both sides before anything goes in your bag.",
    sides: "Their face in front. Your words behind.",
    says: { relief: "The portrait fills the front, up to the raised rim. Add up to two short lines on the back, such as a name or a year." },
    front: { relief: "pendant-relief-gold-front" },
    back: { relief: "pendant-relief-gold-back" },
    backSays: "engraved with “Fatty” and “Best friend”",
    size: ["About the size of a quarter.", html`The pendant is about 1&nbsp;in (25&nbsp;mm) across. A US quarter is just under that. The loop for the chain comes on top of that.`],
    photos: ["On a small pendant, simple wins.", ["Fill the frame with one face", "Eyes clear, both ears in view", "Even daylight", "The original photo, not a screenshot"]],
    asked: [9, 1, 13, 2, 3, 5, 6, 7],
  },
  "portrait-id-tag": {
    under: "Check the number on the preview before anything goes in your bag.",
    sides: "A face people notice. A number they can call.",
    duoSides: "The two of you. And a number to call.",
    says: { duo: "The two of you, the name and the rim stand up from the metal, in an aged gold tone. Your phone number goes on the back, large, on its own line.", relief: "The portrait, name and rim stand up from the metal, in an aged gold tone. Your phone number goes on the back, large, on its own line. Long names can go there too.", line: "The portrait is engraved flat in one dark tone, with the name below if you like. Your phone number goes on the back, large, on its own line. Long names can go there too." },
    front: { duo: "tag-duo-relief-gold-front", relief: "tag-relief-gold-front", line: "tag-{finish}-front" },
    back: { relief: "tag-relief-gold-back", line: "tag-{finish}-back" },
    backSays: "engraved with the sample number (206) 555-0148",
    size: ["Check the size first.", html`The bone is about 1.5&nbsp;×&nbsp;0.9&nbsp;in (39&nbsp;×&nbsp;24&nbsp;mm). At its tallest, it is about as high as a US quarter is wide. Measure the tag your dog or cat wears now and compare.`],
    photos: ["One good photo is enough.", ["One dog or cat, facing the camera", "Eyes clear, both ears in the frame", "Even daylight, no harsh shadows", "The original photo, not a screenshot"]],
    duoPhotos: ["One photo with both of you.", ["You and one pet, close together", "Both faces clear, nothing in front of them", "Even daylight, no harsh shadows", "The original photo, not a screenshot"]],
    asked: [9, 1, 13, 2, 3, 5, 6, 8],
  },
};

/** 3D engraved (relief) beside flat engraved (line). Only the keychain comes in both with different fronts and finishes that a shopper has to weigh. */
const COMPARE = [
  ["Look", "The face stands up from the metal", "Fine, flat lines, like a sketch"],
  ["Finish", "Aged gold tone", "Gold tone or silver tone"],
  ["Size", measure("1, 1.2 or 1.4 in across"), measure("About 1.4 in across")],
  ["Front", "Portrait, up to the rim", "Portrait, with a name below if you like"],
  ["Back", "Up to two short lines, optional", "Up to two short lines, optional"],
  ["Shipping", "Free shipping", "Free shipping"],
];

export function renderProduct(handle) {
  const product = getProduct(handle);
  if (!product) return null;
  const draft = getDraft(handle);
  const opts = draft.design.options;
  track("view_item", { product_handle: handle });
  const full = product.axes.length > 2 && product.optionValues.tier.length > 1; // many choices: set closer, so the button stays on the first screen

  return html`
  <div class="wrap pdp${full ? " pdp-full" : ""}">
    <div class="pdp-gallery" data-gallery>
      ${galleryMarkup(product, opts)}
    </div>
    <div class="pdp-info">
      <p class="eyebrow">${product.wearer}</p>
      <h1 tabindex="-1">${product.headline}</h1>
      <p class="lede" data-lede>${wordsFor(product.lede, opts)}</p>
      <div data-pdp-price>${selectedPrice(product, opts)}</div>
      <form class="pdp-options" data-pdp-options>${optionPickers(product, opts, { name: "pdp" })}</form>
      <a class="btn btn-primary btn-block" href="#/products/${handle}/customize/finish" data-start>${VERB[handle]}</a>
      <p class="small muted center">${STORE.promises.onePiece} ${MORE[handle].under}</p>
    </div>
  </div>
  <div class="wrap pdp-rest">
    <div class="pdp-base">
      <ul class="promises">
        <li><strong>One of one.</strong> ${STORE.promises.onePiece} ${STORE.promises.deletion}</li>
        <li>${STORE.promises.artwork}</li>
        <li>${STORE.promises.timing}</li>
        <li>${STORE.promises.mistake}</li>
      </ul>
      <div class="includes">
        <h2 class="h-small">What you get</h2>
        <ul>${product.includes.map((i) => html`<li>${i}</li>`)}</ul>
        ${product.notIncluded ? html`<p class="not-included"><strong>${product.notIncluded}</strong></p>` : ""}
      </div>
    </div>
  </div>
  <div class="pdp-more" data-more>${moreMarkup(product, opts)}</div>`;
}

function moreMarkup(product, opts) {
  const m = MORE[product.handle];
  const { tier, finish } = opts;
  const duo = !!m.front[opts.who], photos = (duo && m.duoPhotos) || m.photos; // the tag with both of them has a front of its own
  const size = sizeOf(product, opts), sizeSays = m.size[1];
  const kind = { "portrait-id-tag": "tag", "portrait-keychain": "keychain", "portrait-necklace": "pendant" }[product.handle];
  const side = (name, alt) => picture(name, { alt, finish, sizes: "(min-width: 1440px) 620px, (min-width: 700px) 44vw, 84vw" });
  return html`
  <section class="band band-alt sides" aria-labelledby="sides-h">
    <div class="wrap">
      <div class="section-head"><h2 id="sides-h">${(duo && m.duoSides) || m.sides}</h2><p>${wordsFor(m.says, opts)}</p></div>
      <div class="sides-grid">
        <figure>${side(wordsFor(m.front, opts), `Render of the front of the ${TIERS[tier].adj} ${kind}, engraved with ${duo ? "an owner holding their cat" : "a cat portrait"}`)}<figcaption>Front</figcaption></figure>
        <figure>${side(m.back[tier], `Render of the back of the ${TIERS[tier].adj} ${kind}, ${m.backSays}`)}<figcaption>Back</figcaption></figure>
      </div>
    </div>
  </section>
  ${product.handle === "portrait-keychain"
    ? html`<section class="band compare" aria-labelledby="cmp-h">
    <div class="wrap">
      <div class="section-head"><h2 id="cmp-h">3D engraved or flat engraved?</h2><p>Want depth? Choose 3D engraved. Want a name on the front, silver tone or a lower price? Choose flat engraved.</p></div>
      <table class="cmp-table">
        <thead><tr><td></td><th scope="col">3D engraved</th><th scope="col">Flat engraved</th></tr></thead>
        <tbody>${COMPARE.map(([k, r, l]) => html`<tr><th scope="row">${k}</th><td>${r}</td><td>${l}</td></tr>`)}</tbody>
      </table>
    </div>
  </section>`
    : ""}
  <section class="band size" aria-labelledby="size-h">
    <div class="wrap split">
      <div class="split-copy"><h2 id="size-h">${m.size[0]}</h2><p>${typeof sizeSays === "function" ? sizeSays(size) : sizeSays} The engraved piece is a brass alloy.</p><p class="small">${STORE.sampleSpecNote}</p></div>
      <div>${sizeDiagram(product, opts)}</div>
    </div>
  </section>
  ${product.kind === "bone"
    ? html`<section class="band band-alt" aria-labelledby="att-h">
    <div class="wrap">
      <div class="section-head"><h2 id="att-h">On the ring. Not the fabric.</h2><p>Put the split ring on the metal ring (D-ring) of the collar your pet already wears. Check that it is fully closed and the tag hangs freely. Look it over now and then for wear.</p></div>
      ${attachDiagram()}
      <p class="disclosure">Collar not included.</p>
    </div>
  </section>`
    : product.handle === "portrait-necklace"
      ? html`<section class="band band-alt" aria-labelledby="chain-h">
    <div class="wrap split">
      <div class="split-copy"><h2 id="chain-h">Find your length.</h2><p>Choose 16 or 18&nbsp;in.</p></div>
      ${chainDiagram(opts.chain)}
    </div>
  </section>`
      : ""}
  <section class="band notes" aria-label="Before you start">
    <div class="wrap notes-grid">
      <div>
        <h2>${photos[0]}</h2>
        <ul class="ticks">${photos[1].map((t) => html`<li>${t}</li>`)}</ul>
        <a class="more" href="#/help/photo-guide">See the photo guide</a>
      </div>
      ${product.kind === "bone"
        ? html`<div><h2>An ID tag for dogs and cats.</h2><p>It shows your contact number. It does not replace a city or county license tag, and it is not a tracker or a microchip.</p></div>`
        : ""}
      <div>
        <h2>You approve it first.</h2>
        <p>After you order, we draw the artwork from your photo. Nothing is engraved until you approve it. ${STORE.promises.timing} We ship to the United States only.</p>
        <a class="more" href="#/help/processing-and-shipping">See shipping</a>
      </div>
      <div>
        <h2>If something isn’t right.</h2>
        <p>${STORE.promises.mistake} ${STORE.promises.damaged} ${STORE.promises.cancel}</p>
        <a class="more" href="#/help/changes-and-returns">See changes and returns</a>
      </div>
      ${product.handle === "portrait-keychain" ? html`<div><h2>For someone who shows everyone the photos.</h2><p>Giving it as a gift? Ask them for a favorite. You need one clear picture of the face, and permission to use it.</p></div>` : ""}
      ${product.handle === "portrait-necklace" ? html`<div><h2>In memory of a pet you miss.</h2><p>A photo you already have can be enough. Pick the one that shows the face most clearly. The back has room for a name and a year.</p></div>` : ""}
    </div>
  </section>
  <section class="band faq-band" aria-labelledby="pq-h">
    <div class="wrap faq-grid"><h2 id="pq-h">Before you order.</h2>${faq(questions(...m.asked))}</div>
  </section>`;
}

/** The pictures that match what is selected: nothing from another engraving tier or finish, or with something else on the front. */
export function galleryItems(product, options) {
  return product.gallery.filter((g) => ["tier", "finish", "who"].every((key) => !g[key] || g[key] === options[key]));
}

const frameOf = (g) => ({ cls: [g.frame ? `on-${g.frame}` : "", g.zoom ? "is-cut" : ""].filter(Boolean).join(" "), style: g.zoom ? html`style="--zoom:${g.zoom[0]};--at:${g.zoom[1]}"` : "" });

/** One large view of the gallery: a picture, or the keychain in 3D, which is that picture until a visitor opens the view (views/view3d.js).
    The slider is there for the keyboard, for screen readers and for everyone who would rather tap than drag. */
export function gallerySlide(g, i, on, finish) {
  const { cls, style } = frameOf(g);
  const large = () => picture(g.img, { alt: g.alt, finish, focus: g.focus, sizes: "(min-width: 1440px) 800px, (min-width: 1024px) 56vw, 100vw", eager: on });
  return html`<figure class="gallery-slide ${cls}" ${style} ${on ? "" : "hidden"} data-slide="${i}">
          ${g.canvas
            ? html`<div class="view3d" data-view3d>${large()}<canvas data-view="${g.canvas}" role="img" aria-label="${fillFinish(g.alt, finish)}"></canvas>
            <input class="view3d-turn" type="range" min="${-LIMIT}" max="${LIMIT}" step="5" value="0" aria-label="Turn the keychain"><p class="view3d-note" role="status"></p></div>`
            : large()}
          ${g.real || g.note ? html`<figcaption>${g.real ? realChip(g.real) : html`<span class="chip">${g.note}</span>`}</figcaption>` : ""}
        </figure>`;
}

function galleryMarkup(product, options, active = 0) {
  const finish = options.finish;
  const items = galleryItems(product, options);
  const on = items[active] ? active : 0;
  return html`
    <div class="gallery-main">
      ${items.map((g, i) => gallerySlide(g, i, i === on, finish))}
    </div>
    <div class="thumbs" role="group" aria-label="Product images">
      ${items.map(
        (g, i) => html`<button type="button" class="thumb ${frameOf(g).cls}" ${frameOf(g).style} aria-pressed="${i === on}" data-thumb="${i}" aria-label="${g.canvas ? "3D view, image" : "Image"} ${i + 1} of ${items.length}">
          ${picture(g.img, { alt: "", finish, focus: g.focus, sizes: "72px" })}${g.canvas ? html`<span class="thumb-3d" aria-hidden="true">3D</span>` : ""}
        </button>`
      )}
    </div>`;
}

export function bindProduct(root, handle) {
  const product = getProduct(handle);
  const draft = getDraft(handle);
  const gallery = $("[data-gallery]", root);
  let close3d = null; // the 3D view runs only while it is the picture being looked at
  const see = () => {
    close3d?.();
    const box = $("[data-slide]:not([hidden]) [data-view3d]", gallery);
    close3d = box && open3d(box);
  };
  const bindThumbs = () =>
    $$("[data-thumb]", gallery).forEach((b) =>
      b.addEventListener("click", () => {
        const i = b.dataset.thumb;
        $$("[data-slide]", gallery).forEach((s) => (s.hidden = s.dataset.slide !== i));
        $$("[data-thumb]", gallery).forEach((t) => t.setAttribute("aria-pressed", String(t === b)));
        see();
      })
    );
  bindThumbs();
  const pictures = () => galleryMarkup(product, draft.design.options).s;
  let shown = pictures(); // another size has the same pictures: they stay, and so does an open 3D view
  $("[data-pdp-options]", root)?.addEventListener("change", (e) => {
    const input = e.target.closest("[data-opt]");
    if (!input) return;
    setOption(draft, product, input.dataset.opt, input.value);
    // re-render pickers (availability) and gallery images for the finish
    $("[data-pdp-options]", root).innerHTML = optionPickers(product, draft.design.options, { name: "pdp" }).s;
    const price = $("[data-pdp-price]", root);
    if (price) price.innerHTML = selectedPrice(product, draft.design.options).s;
    // another engraving style or another front starts at its first picture; a new finish stays on the picture being looked at
    if (pictures() !== shown) {
      const prev = Number($("[data-thumb][aria-pressed='true']", gallery)?.dataset.thumb || 0);
      gallery.innerHTML = galleryMarkup(product, draft.design.options, ["tier", "who"].includes(input.dataset.opt) ? 0 : prev).s;
      shown = pictures();
      bindThumbs();
      see();
    }
    $("[data-lede]", root).textContent = wordsFor(product.lede, draft.design.options);
    $("[data-more]", root).innerHTML = moreMarkup(product, draft.design.options).s;
    $(`[data-opt="${input.dataset.opt}"][value="${input.value}"]`, root)?.focus();
  });
}
