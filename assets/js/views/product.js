import { html, $$, $ } from "../lib/dom.js";
import { picture, conceptChip, realChip, priceLine, shipChip } from "./media.js";
import { getProduct, optionState, findVariant, tierPrice } from "../api/catalog.js";
import { measure, money } from "../lib/format.js";
import { STORE, AXES, TIERS } from "../config/store.js";
import { getDraft, setOption } from "../state.js";
import { sizeDiagram, attachDiagram, chainDiagram } from "./diagrams.js";
import { templateFor } from "../lib/engraving.js";
import { track } from "../lib/track.js";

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
    const values = product.optionValues[key] || [];
    if (values.length <= 1 && key !== "tier") return "";
    const states = values.map((v) => ({ v, st: optionState(product, options, key, v.id) }));
    const current = values.find((v) => v.id === options[key]);
    const control = (v, st, body) => html`<label class="${axis.style === "cards" ? "tier-card" : axis.style === "swatches" ? "swatch" : "choice"} ${st.available ? "" : "is-unavailable"}">
        <input type="radio" name="${name}-${key}" value="${v.id}" ${options[key] === v.id ? "checked" : ""} ${st.available ? "" : "disabled"} data-opt="${key}" ${st.available ? "" : html`aria-describedby="${name}-${key}-${v.id}-why"`}>
        ${body}
      </label>`;
    return html`<fieldset class="opt-group">
      <legend>${axis.label} <span class="legend-value">${current?.name || ""}</span></legend>
      <div class="${axis.style === "cards" ? "tier-cards" : axis.style === "swatches" ? "swatches" : "chips"}">
        ${states.map(({ v, st }) =>
          control(
            v,
            st,
            axis.style === "cards"
              ? html`<span class="tier-name">${v.name}</span><span class="tier-title">${v.title}</span>${st.available ? tierPriceLine(product, v.id) : html`<span class="tier-status">Coming soon</span>`}`
              : axis.style === "swatches"
                ? html`<span class="swatch-dot" style="background:${v.swatch}" aria-hidden="true"></span><span class="swatch-name">${v.name}</span>`
                : html`<span>${v.name}</span>`
          )
        )}
      </div>
      ${key === "tier" && current ? html`<p class="opt-note">${current.description}</p>` : ""}
      ${states.filter(({ st }) => !st.available).map(({ v, st }) => html`<p class="opt-note" id="${name}-${key}-${v.id}-why">${v.name}: ${st.reason}</p>`)}
    </fieldset>`;
  });
  return html`${groups}
  <p class="opt-static"><span class="opt-k">Shape</span> ${measure(product.size.label)} <span class="tag-sample">Sample spec</span></p>`;
}

/** The price of what is selected, with free shipping and the demo label where they belong. */
const selectedPrice = (product, options) => priceLine(findVariant(product, options)?.price ?? product.priceFrom, options.tier);

/** What the front carries. Depends on the engraving style: the Relief keychain has no room for a name there. */
const frontText = (product, options) =>
  product.kind === "bone"
    ? "Your pet’s portrait, with their name underneath if you like. Long names can go on the back."
    : templateFor(product, options).front.name
      ? "Your pet’s portrait, with a name underneath if you like."
      : product.tierKind
        ? "Your pet’s portrait, up to the rim. A name can go on the back."
        : "Your pet’s portrait.";

export function renderProduct(handle) {
  const product = getProduct(handle);
  if (!product) return null;
  const draft = getDraft(handle);
  const opts = draft.design.options;
  track("view_item", { product_handle: handle });
  const isTag = product.kind === "bone";

  return html`
  <div class="wrap pdp">
    <div class="pdp-gallery" data-gallery>
      ${galleryMarkup(product, opts)}
    </div>
    <div class="pdp-info">
      <p class="eyebrow">${product.wearer}</p>
      <h1 tabindex="-1">${product.title}</h1>
      <p class="lede">${product.summary}</p>
      <div data-pdp-price>${selectedPrice(product, opts)}</div>
      <form class="pdp-options" data-pdp-options>${optionPickers(product, opts, { name: "pdp" })}</form>
      <div class="includes">
        <h2 class="h-small">What you get</h2>
        <ul>${product.includes.map((i) => html`<li>${i}</li>`)}</ul>
        ${product.notIncluded ? html`<p class="not-included"><strong>${product.notIncluded}</strong></p>` : ""}
      </div>
      <a class="btn btn-primary btn-block" href="#/products/${handle}/customize/finish" data-start>${VERB[handle]}</a>
      <p class="small muted center">You’ll see both sides before anything goes in your bag.</p>
    </div>
  </div>

  <div class="wrap pdp-details">
    <div class="detail-col">
    <section aria-labelledby="eng-h" class="detail-card">
      <h2 id="eng-h">What gets engraved</h2>
      <dl class="spec">
        <div><dt>Front</dt><dd data-front-text>${frontText(product, opts)}</dd></div>
        <div><dt>Back</dt><dd>${isTag ? "Your phone number, large, on its own line. An optional second line." : "Up to two short lines, optional. No phone number needed."}</dd></div>
        <div><dt>Style</dt><dd data-tier-text>${TIERS[opts.tier].description}</dd></div>
      </dl>
    </section>
    <section aria-labelledby="size-h" class="detail-card">
      <h2 id="size-h">Size guide</h2>
      <div data-size-diagram>${sizeDiagram(product, opts)}</div>
      <p class="small muted">${STORE.sampleSpecNote}</p>
    </section>
    </div>
    <div class="detail-col">
    ${isTag
      ? html`<section aria-labelledby="att-h" class="detail-card">
          <h2 id="att-h">How it attaches</h2>
          ${attachDiagram()}
          <p class="small"><strong>Collar not included.</strong> The split ring goes on the metal ring (D-ring) of the collar your pet already wears.</p>
        </section>`
      : product.handle === "portrait-necklace"
        ? html`<section aria-labelledby="chain-h" class="detail-card">
            <h2 id="chain-h">Chain length guide</h2>
            <div data-chain-diagram>${chainDiagram(opts.chain)}</div>
          </section>`
        : html`<section aria-labelledby="ring-h" class="detail-card">
            <h2 id="ring-h">On your keys</h2>
            <p>The disc hangs from a small connector ring on a large key ring, about 30&nbsp;mm across, so it slides onto a full set of keys.</p>
            <p class="small muted">${STORE.sampleSpecNote}</p>
          </section>`}
    <section aria-labelledby="photo-h" class="detail-card">
      <h2 id="photo-h">Photos that work</h2>
      <ul class="ticks">
        <li>One pet, facing the camera</li>
        <li>Eyes clear and both ears in the frame</li>
        <li>Even daylight, no harsh shadows</li>
        <li>The original photo, not a screenshot</li>
      </ul>
      <a class="text-link" href="#/help/photo-guide">Photo guide</a>
    </section>
    <section aria-labelledby="ship-h" class="detail-card">
      <h2 id="ship-h">Making and shipping</h2>
      <p>Each piece is made to order from your design. Relief pieces ship free. Processing time, shipping for Line pieces and the policy for changing a custom order are being finalized.</p>
      <a class="text-link" href="#/help/processing-and-shipping">What’s confirmed so far</a>
    </section>
    </div>
  </div>`;
}

/** The pictures that match what is selected: nothing from another engraving tier or finish. */
export function galleryItems(product, options) {
  return product.gallery.filter((g) => (!g.tier || g.tier === options.tier) && (!g.finish || g.finish === options.finish));
}

function galleryMarkup(product, options, active = 0) {
  const finish = options.finish;
  const items = galleryItems(product, options);
  const on = items[active] ? active : 0;
  const frame = (g) => (g.frame ? `on-${g.frame}` : "");
  return html`
    <div class="gallery-main">
      ${items.map(
        (g, i) => html`<figure class="gallery-slide ${frame(g)}" ${i === on ? "" : "hidden"} data-slide="${i}">
          ${picture(g.img, { alt: g.alt, finish, focus: g.focus, sizes: "(min-width: 1024px) 640px, 100vw", eager: i === on })}
          <figcaption>${g.real ? realChip(g.real) : conceptChip(g.chip ? `Concept preview · ${g.chip}` : undefined)}</figcaption>
        </figure>`
      )}
    </div>
    <div class="thumbs" role="group" aria-label="Product images">
      ${items.map(
        (g, i) => html`<button type="button" class="thumb ${frame(g)}" aria-pressed="${i === on}" data-thumb="${i}" aria-label="Image ${i + 1} of ${items.length}">
          ${picture(g.img, { alt: "", finish, focus: g.focus, sizes: "72px" })}
        </button>`
      )}
    </div>`;
}

export function bindProduct(root, handle) {
  const product = getProduct(handle);
  const draft = getDraft(handle);
  const gallery = $("[data-gallery]", root);
  const bindThumbs = () =>
    $$("[data-thumb]", gallery).forEach((b) =>
      b.addEventListener("click", () => {
        const i = b.dataset.thumb;
        $$("[data-slide]", gallery).forEach((s) => (s.hidden = s.dataset.slide !== i));
        $$("[data-thumb]", gallery).forEach((t) => t.setAttribute("aria-pressed", String(t === b)));
      })
    );
  bindThumbs();
  $("[data-pdp-options]", root)?.addEventListener("change", (e) => {
    const input = e.target.closest("[data-opt]");
    if (!input) return;
    setOption(draft, product, input.dataset.opt, input.value);
    // re-render pickers (availability) and gallery images for the finish
    $("[data-pdp-options]", root).innerHTML = optionPickers(product, draft.design.options, { name: "pdp" }).s;
    const price = $("[data-pdp-price]", root);
    if (price) price.innerHTML = selectedPrice(product, draft.design.options).s;
    // a new engraving tier starts at its first picture; a new finish stays on the picture being looked at
    const prev = Number($("[data-thumb][aria-pressed='true']", gallery)?.dataset.thumb || 0);
    gallery.innerHTML = galleryMarkup(product, draft.design.options, input.dataset.opt === "tier" ? 0 : prev).s;
    bindThumbs();
    const style = $("[data-tier-text]", root);
    if (style) style.textContent = TIERS[draft.design.options.tier].description;
    const front = $("[data-front-text]", root);
    if (front) front.textContent = frontText(product, draft.design.options);
    const size = $("[data-size-diagram]", root);
    if (size) size.innerHTML = sizeDiagram(product, draft.design.options).s;
    const cd = $("[data-chain-diagram]", root);
    if (cd) cd.innerHTML = chainDiagram(draft.design.options.chain).s;
    $(`[data-opt="${input.dataset.opt}"][value="${input.value}"]`, root)?.focus();
  });
}
