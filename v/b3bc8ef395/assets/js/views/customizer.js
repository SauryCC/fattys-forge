import { html, raw, $, $$, announce } from "../lib/dom.js";
import { getProduct, findVariant, maxQuantity, optionState, optionSummary, shippingNote, sizeOf, valuesFor } from "../api/catalog.js";
import * as cart from "../api/cart.js";
import { getDraft, setDraftPhoto, setOption, changed, resetDraft, startMatchingDraft, matchingKeychainDesign, SAMPLES, owner } from "../state.js";
import { STORE, SAMPLE, AXES } from "../config/store.js";
import { optionPickers } from "./product.js";
import { pieceSVG, describeSide, previewNote } from "./preview.js";
import { setFlip } from "./home.js";
import { ICON, updateBagCount } from "./layout.js";
import { photoTips } from "./tips.js";
import { picture, conceptChip, realChip, shipChip } from "./media.js";
import { chainDiagram } from "./diagrams.js";
import { measure, money } from "../lib/format.js";
import { validateDesign, engravingSummary, templateFor } from "../lib/engraving.js";
import { validateText, normalizePhone, fitLine } from "../lib/validate.js";
import { intake, PhotoError, sizeWarnings } from "../lib/photo-intake.js";
import { addPhoto, getPhoto, release } from "../lib/photo-store.js";
import { clamp, layout, nudge, setZoom, defaultCrop, ZOOM_MIN, ZOOM_MAX } from "../lib/crop.js";
import { track } from "../lib/track.js";

export const STEPS = [
  { id: "finish", title: "Choose your style", short: "Style" },
  { id: "photo", title: "Add a photo", short: "Photo" },
  { id: "personalize", title: "Personalize", short: "Text" },
  { id: "review", title: "Review both sides", short: "Review" },
];

const started = new Set();

function stepIndex(id) {
  return STEPS.findIndex((s) => s.id === id);
}

function unitPrice(product, design) {
  const v = findVariant(product, design.options);
  return v ? v.price : null;
}

/* ------------------------------------------------------------------ render */

export function renderCustomizer(handle, step, ctx) {
  const product = getProduct(handle);
  if (!product) return null;
  let d = getDraft(handle);
  // Starting again from step 1 after a design was added begins a fresh design.
  if (step === "finish" && d.addedKey && d.mode === "new") d = resetDraft(handle);
  if (!STEPS.some((s) => s.id === step) && step !== "added") step = "finish";
  if (step === "added" && !d.addedKey) step = "review";
  const idx = stepIndex(step);
  const editing = d.mode === "edit";
  if (!started.has(d.design.designId)) {
    started.add(d.design.designId);
    track("start_customization", { product_handle: handle });
  }
  if (step === "review") track("review_design", { product_handle: handle });
  ctx.step = step;

  const title = step === "added" ? "Added to your bag" : STEPS[idx].title;
  return html`
  <div class="cz" data-step="${step}" data-handle="${handle}">
    <div class="wrap cz-head">
      <p class="eyebrow">${editing ? "Editing a bag item" : "Customize"} · ${product.title}</p>
      <h1 tabindex="-1">${title}</h1>
      ${step !== "added" ? stepper(handle, idx, d) : ""}
      ${editing ? html`<p class="edit-note">${ICON.info} Changes apply only to this item. <a href="#/bag" data-cancel-edit>Cancel and go back to your bag</a></p>` : ""}
    </div>
    <div class="wrap cz-grid">
      <section class="cz-preview ${step === "photo" || step === "added" ? "hide-compact" : ""}" aria-label="Preview">
        ${previewStage(product, d, step)}
      </section>
      <section class="cz-panel" aria-label="${title}">
        ${step === "finish" ? finishStep(product, d) : ""}
        ${step === "photo" ? photoStep(product, d) : ""}
        ${step === "personalize" ? personalizeStep(product, d) : ""}
        ${step === "review" ? reviewStep(product, d) : ""}
        ${step === "added" ? addedStep(product, d) : ""}
      </section>
    </div>
    ${step !== "added" ? bar(product, d, idx) : ""}
  </div>`;
}

function stepper(handle, idx, d) {
  return html`<ol class="stepper" aria-label="Steps">
    ${STEPS.map((s, i) => {
      const state = i < idx ? "done" : i === idx ? "current" : "todo";
      const reachable = i < idx || (i > idx && canReach(handle, d, i));
      const label = html`<span class="step-num" aria-hidden="true">${i < idx ? ICON.check : i + 1}</span><span class="step-name">${s.short}</span>`;
      return html`<li class="step ${state}" ${i === idx ? html`aria-current="step"` : ""}>
        ${reachable && i !== idx ? html`<a href="#/products/${handle}/customize/${s.id}"><span class="visually-hidden">Step ${i + 1}: </span>${label}</a>` : html`<span class="step-static"><span class="visually-hidden">Step ${i + 1}: </span>${label}</span>`}
      </li>`;
    })}
  </ol>
  <p class="step-count">Step ${idx + 1} of ${STEPS.length}</p>`;
}

function canReach(handle, d, i) {
  const product = getProduct(handle);
  if (i >= 2 && !d.design.photoId && !d.design.textOnly) return false;
  if (i >= 3 && !validateDesign(product, d.design).ok) return false;
  return true;
}

function previewStage(product, d, step) {
  const side = step === "review" || step === "personalize" ? d.side : "front";
  const showSafe = step === "photo" || step === "personalize";
  return html`
    <div class="preview-card">
      <div class="flip cz-flip" data-side="${side}" data-preview>
        ${previewFaces(product, d, { safe: showSafe, side })}
      </div>
      <div class="seg" role="group" aria-label="Preview side">
        <button type="button" class="seg-btn" aria-pressed="${side === "front"}" data-side-btn="front">Front</button>
        <button type="button" class="seg-btn" aria-pressed="${side === "back"}" data-side-btn="back">Back</button>
      </div>
      <p class="preview-label">${ICON.info} ${previewNote(d.design)}</p>
      ${STORE.flags.originalColorsToggle && d.design.photoId && (step === "photo" || step === "personalize")
        ? html`<label class="switch"><input type="checkbox" data-color-photo ${d.colorPhoto ? "checked" : ""}><span class="switch-ui" aria-hidden="true"></span><span>Show original colors <span class="muted small">Only to check your photo. The engraving itself has no colors</span></span></label>`
        : ""}
    </div>`;
}

function previewFaces(product, d, { safe, side }) {
  const front = pieceSVG({ product, design: d.design, side: "front", safeArea: safe, color: d.colorPhoto, label: describeSide(product, d.design, "front") });
  const back = pieceSVG({ product, design: d.design, side: "back", safeArea: safe, label: describeSide(product, d.design, "back") });
  return html`<div class="flip-inner"><div class="face face-front" aria-hidden="${side !== "front"}">${raw(front)}</div><div class="face face-back" aria-hidden="${side !== "back"}">${raw(back)}</div></div>`;
}

/* ---- step 1 */
/** Says which choices don't change the price: those that are really open for this engraving style. */
function samePrice(product, options) {
  const offered = product.variants.filter((v) => v.available && v.options.tier === options.tier);
  const words = { finish: "finish", size: "size", chain: "chain length" };
  const open = Object.keys(words).filter((k) => new Set(offered.map((v) => v.options[k])).size > 1);
  if (!open.length || new Set(offered.map((v) => v.price)).size !== 1) return "";
  return html`<p class="small muted">The price is the same for every ${open.map((k) => words[k]).join(" and ")}.</p>`;
}

function finishStep(product, d) {
  return html`
    <form data-cz-options class="stack">${optionPickers(product, d.design.options, { name: "cz" })}</form>
    ${product.optionValues.chain ? html`<div class="detail-card compact" data-chain-diagram>${chainDiagram(d.design.options.chain)}</div>` : ""}
    <div data-same-price>${samePrice(product, d.design.options)}</div>
    ${product.notIncluded ? html`<p class="small"><strong>${product.notIncluded}</strong> Includes ${product.includes.join(" and ").toLowerCase()}.</p>` : html`<p class="small">Includes ${product.includes.join(", ").toLowerCase()}.</p>`}`;
}

/* ---- step 2 */
function photoStep(product, d) {
  const photo = getPhoto(d.design.photoId);
  const cfg = STORE.photo;
  const kind = product.kind === "bone" ? "tag" : product.kind === "disc" ? "keychain" : "pendant";
  if (!photo) {
    return html`
      <div class="dropzone" data-dropzone>
        <div class="dz-icon" aria-hidden="true">${ICON.photo}</div>
        <p class="dz-title">Add a clear photo of one pet.</p>
        <div class="btn-row">
          <label class="btn btn-primary file-btn">Choose Photo<input type="file" accept="image/*,.heic,.heif" class="visually-hidden" data-file></label>
          ${STORE.flags.cameraCaptureButton ? html`<label class="btn btn-secondary file-btn only-touch">${ICON.camera} Take Photo<input type="file" accept="image/*" capture="environment" class="visually-hidden" data-file></label>` : ""}
        </div>
        <p class="small muted">${cfg.acceptedLabel}, up to ${Math.round(cfg.maxBytes / 1024 / 1024)}&nbsp;MB. <span class="only-fine">You can also drag a photo here.</span></p>
      </div>
      <div class="form-alert" role="alert" data-photo-error hidden></div>
      <div class="samples">
        <p class="small"><strong>No photo handy?</strong> Try the flow with a sample:</p>
        <div class="btn-row">
          <button type="button" class="sample-btn" data-sample="fatty">${picture(SAMPLE.photo.thumb, { alt: "", sizes: "52px" })}${SAMPLE.photo.label}</button>
        </div>
      </div>
      ${photoTips()}
      <p class="privacy-note">${ICON.info} Your photo stays in this browser tab. In this prototype it isn’t uploaded anywhere, and location data in the file is removed.</p>`;
  }
  const warn = photo.warnings || [];
  return html`
    <div class="crop-wrap">
      <div class="crop-stage" tabindex="0" role="group" aria-roledescription="photo position" aria-label="Photo position. Drag the photo, or use the arrow keys to move it and plus or minus to zoom." data-crop-stage>
        <img src="${photo.url}" alt="" draggable="false" data-crop-img>
        <div class="crop-ring" aria-hidden="true"></div>
        <div class="crop-safe" aria-hidden="true"></div>
      </div>
      <div class="crop-side">
        <div class="mini-preview show-compact" aria-hidden="true" data-mini>${raw(pieceSVG({ product, design: d.design, side: "front", color: d.colorPhoto }))}</div>
        ${photo.art ? html`<p class="small center show-compact" data-art-note>Sample artwork, drawn from this photo.</p>` : ""}
        <p class="small muted">Keep the eyes and both ears inside the dashed circle. That’s the area that gets engraved on the ${kind}.</p>
      </div>
    </div>
    <div class="crop-controls">
      <label class="range">
        <span>Zoom</span>
        <input type="range" min="${ZOOM_MIN}" max="${ZOOM_MAX}" step="0.01" value="${d.design.crop.zoom}" data-zoom aria-valuetext="${Math.round(d.design.crop.zoom * 100)} percent">
      </label>
      <div class="nudge" role="group" aria-label="Move photo">
        <button type="button" class="icon-btn" data-nudge="0,-1" aria-label="Move photo up">${ICON.up}</button>
        <button type="button" class="icon-btn" data-nudge="-1,0" aria-label="Move photo left">${ICON.left}</button>
        <button type="button" class="icon-btn" data-nudge="1,0" aria-label="Move photo right">${ICON.right}</button>
        <button type="button" class="icon-btn" data-nudge="0,1" aria-label="Move photo down">${ICON.down}</button>
        <button type="button" class="btn btn-tertiary btn-sm" data-reset-crop>Reset</button>
      </div>
    </div>
    <p class="photo-meta">${photo.source === "sample" ? html`Sample: ${photo.label}. ` : ""}<span class="nb">${photo.originalWidth || photo.width} × ${photo.originalHeight || photo.height} px</span>, ${photo.width > photo.height ? "landscape" : photo.width < photo.height ? "portrait" : "square"}${photo.convertedFrom ? html`, converted from ${photo.convertedFrom}` : ""}.</p>
    ${warn.map((w) => html`<p class="form-warning">${ICON.alert} ${w}</p>`)}
    <div class="form-alert" role="alert" data-photo-error hidden></div>
    <div class="btn-row">
      <label class="btn btn-secondary file-btn">Replace Photo<input type="file" accept="image/*,.heic,.heif" class="visually-hidden" data-file></label>
      <button type="button" class="btn btn-tertiary" data-remove-photo>Remove Photo</button>
    </div>
    ${photo.source === "sample" && photo.credit ? html`<p class="small muted">${photo.credit}</p>` : ""}`;
}

/* ---- step 3 */
function field(key, cfg, value, { type = "text", extra = "", describe = "", disabled = false, note = "" } = {}) {
  const id = `f-${key}`;
  return html`<div class="field" data-field="${key}">
    <label for="${id}">${cfg.label}${cfg.optional ? html` <span class="opt">(optional)</span>` : ""}</label>
    ${cfg.hint ? html`<p class="hint" id="${id}-hint">${cfg.hint}</p>` : ""}
    <input id="${id}" name="${key}" type="${type}" value="${value || ""}" ${raw(extra)} ${disabled ? "disabled" : ""}
      aria-describedby="${[cfg.hint ? `${id}-hint` : "", `${id}-meter`, `${id}-err`, describe].filter(Boolean).join(" ")}" data-input="${key}">
    <p class="meter" id="${id}-meter" data-meter="${key}"></p>
    <p class="field-error" id="${id}-err" data-error="${key}" hidden></p>
    ${note ? html`<p class="hint">${note}</p>` : ""}
  </div>`;
}

function personalizeStep(product, d) {
  const t = d.design.text;
  const f = product.fields;
  const isTag = product.kind === "bone";
  const nameOpts = 'autocomplete="off" autocapitalize="words" spellcheck="false"';
  return html`<form class="stack" data-text-form novalidate>
    ${f.name && templateFor(product, d.design.options).front.name
      ? field("name", { ...f.name, optional: true }, t.name, { extra: nameOpts })
      : product.tierKind?.[d.design.options.tier] ? html`<p class="small muted">On Relief the portrait fills the whole front. A name can go on the back.</p>` : ""}
    ${isTag
      ? html`<fieldset class="opt-group inline">
          <legend>Where should the name go?</legend>
          <div class="chips">
            <label class="choice"><input type="radio" name="namePlacement" value="front" ${t.namePlacement !== "back" ? "checked" : ""} data-placement> <span>Front</span></label>
            <label class="choice"><input type="radio" name="namePlacement" value="back" ${t.namePlacement === "back" ? "checked" : ""} data-placement> <span>Back</span></label>
          </div>
          <p class="hint">Long names fit better on the back.</p>
        </fieldset>
        ${field("phone", { ...f.phone, optional: false }, t.phone, { type: "tel", extra: 'inputmode="tel" autocomplete="tel" placeholder="(206) 555-0148"' })}
        ${field("line2", { ...f.line2, optional: true }, t.namePlacement === "back" ? "" : t.line2, {
          extra: 'autocomplete="off" spellcheck="false"',
          disabled: t.namePlacement === "back",
          note: t.namePlacement === "back" ? "The name uses the second line on the back." : "",
        })}`
      : html`
        ${field("line1", { ...f.line1, optional: true }, t.line1, { extra: 'autocomplete="off" spellcheck="false"' })}
        ${field("line2", { ...f.line2, optional: true }, t.line2, { extra: 'autocomplete="off" spellcheck="false"' })}
        <p class="small muted">No phone number needed on this piece.</p>`}
    <p class="small muted">Engraved exactly as typed, including capital letters.</p>
  </form>`;
}

/* ---- step 4 */
/** What "See an engraved sample" opens: always the engraving tier that is selected. */
const ENGRAVED_SAMPLE = {
  line: {
    img: "line-portrait",
    alt: "Fatty as a fine-line engraving on gold tone (concept preview)",
    short: "concept preview of Fatty",
    chip: conceptChip(),
    text: "This shows the flat fine-line style of Line, made from a photo of Fatty.",
  },
  relief: {
    img: "real-piece-close",
    alt: "A finished gold-tone Relief keychain with Fatty’s face raised from the metal",
    short: "photo of a finished keychain",
    chip: realChip("Real piece · Relief"),
    text: "This is a finished Relief keychain.",
  },
};

function reviewStep(product, d) {
  const des = d.design;
  const price = unitPrice(product, des);
  const qty = d.qty || 1;
  const photo = getPhoto(des.photoId);
  const rows = engravingSummary(product, des);
  const sample = ENGRAVED_SAMPLE[des.options.tier] || ENGRAVED_SAMPLE.line;
  const already = d.addedKey && d.mode === "new";
  const opt = product.optionValues;
  return html`
    ${already
      ? html`<div class="notice notice-ok" role="status">${ICON.check}<div><p><strong>This design is already in your bag.</strong> To make another, start a new design.</p>
          <div class="btn-row"><a class="btn btn-secondary btn-sm" href="#/bag">View Bag</a><button type="button" class="btn btn-tertiary btn-sm" data-new-design>Start a New Design</button></div></div></div>`
      : ""}
    ${d.reconfirm && !des.confirmed ? html`<div class="notice notice-warn" role="status">${ICON.alert}<p>You changed the design, so please check it again.</p></div>` : ""}
    <dl class="review-list">
      ${(product.axes || []).filter((key) => key !== "size").map((key) => {
        const v = opt[key]?.find((o) => o.id === des.options[key]);
        if (!v) return "";
        const label = AXES[key].label;
        return html`<div><dt>${label}</dt><dd><span>${v.name}${key === "tier" ? html` <span class="muted small">(${v.title.replace(/^[A-Z](?=[a-z])/, (ch) => ch.toLowerCase())})</span>` : ""}</span><a href="#/products/${product.handle}/customize/finish" class="edit-link">Edit<span class="visually-hidden"> ${label.toLowerCase()}</span></a></dd></div>`;
      })}
      <div><dt>Size</dt><dd><span>${measure(sizeOf(product, des.options).label)} <span class="tag-sample">Sample spec</span></span>${valuesFor(product, des.options, "size").length > 1 ? html`<a href="#/products/${product.handle}/customize/finish" class="edit-link">Edit<span class="visually-hidden"> size</span></a>` : ""}</dd></div>
      <div><dt>Photo</dt><dd><span class="with-thumb">${photo ? html`<span class="crop-thumb"><img src="${photo.url}" alt="" style="${cropStyle(photo, des.crop)}"></span> ${photo.source === "sample" ? "Sample photo" : "Your photo"}, cropped as shown` : "None"}</span><a href="#/products/${product.handle}/customize/photo" class="edit-link">Edit<span class="visually-hidden"> photo</span></a></dd></div>
      ${rows.map((r) => html`<div><dt>${r.label}</dt><dd><span>${r.value}</span><a href="#/products/${product.handle}/customize/personalize" class="edit-link">Edit<span class="visually-hidden"> ${r.label.toLowerCase()} text</span></a></dd></div>`)}
      <div><dt>Includes</dt><dd><span>${product.includes.join(", ")}${product.notIncluded ? html`. <strong>${product.notIncluded}</strong>` : ""}</span></dd></div>
    </dl>
    <div class="qty-row">
      <span class="qty-label" id="qty-label">Quantity</span>
      ${qtyStepper("cz", qty, "qty-label")}
      <p class="small muted qty-note">More than one makes copies of this exact design. For another pet, start a new design.</p>
    </div>
    <p class="sample-link"><button type="button" class="text-link as-link" data-open-sample>See an engraved sample</button> <span class="small muted">(${sample.short}, not your pet)</span></p>
    <label class="confirm ${des.confirmed ? "is-on" : ""}">
      <input type="checkbox" data-confirm ${des.confirmed ? "checked" : ""} aria-describedby="confirm-hint">
      <span>${product.confirmLabel}</span>
    </label>
    <p class="hint" id="confirm-hint">${product.needsPhone ? "Flip to the back to check the number digit by digit." : "Check both sides of the preview."} We engrave your words exactly as typed. The portrait’s detail may vary from this preview. After you order, you approve the artwork before we engrave it.</p>
    <div class="form-alert" role="alert" data-review-error hidden></div>
    <dialog class="sheet" data-sample-dialog aria-labelledby="sample-h">
      <div class="sheet-head"><h2 id="sample-h">Engraved sample</h2><button type="button" class="icon-btn" data-close-dialog aria-label="Close">${ICON.close}</button></div>
      ${picture(sample.img, { alt: sample.alt, sizes: "(min-width: 600px) 520px, 90vw" })}
      <p class="small muted">${sample.chip} ${sample.text} It isn’t your pet and isn’t generated from your photo.</p>
    </dialog>`;
}

export function qtyStepper(id, qty, labelledby) {
  const max = maxQuantity();
  return html`<div class="qty" data-qty="${id}">
    <button type="button" class="icon-btn" data-qty-step="-1" aria-label="Decrease quantity" ${qty <= 1 ? "disabled" : ""}>−</button>
    <input type="number" inputmode="numeric" min="1" max="${max}" value="${qty}" aria-labelledby="${labelledby}" data-qty-input>
    <button type="button" class="icon-btn" data-qty-step="1" aria-label="Increase quantity" ${qty >= max ? "disabled" : ""}>+</button>
  </div>`;
}

export function cropStyle(photo, crop) {
  const L = layout(photo, crop, 1);
  return `left:${(L.x * 100).toFixed(2)}%;top:${(L.y * 100).toFixed(2)}%;width:${(L.w * 100).toFixed(2)}%;height:${(L.h * 100).toFixed(2)}%`;
}

/* ---- added */
function addedStep(product, d) {
  const line = cart.getLine(d.addedKey);
  const c = cart.getCart();
  return html`
    <div class="notice notice-ok" role="status">${ICON.check}<div><p><strong>${product.title} added.</strong> ${line ? html`<span class="nb">${line.quantity} × ${money(line.unitPrice)}</span> ${shipChip(line.design.options.tier)}` : ""}</p></div></div>
    ${product.kind === "bone" && STORE.flags.matchingKeychainOffer && line ? html`<div data-offer>${offerMarkup(line.design)}</div>` : ""}
    <div class="btn-row stack-sm">
      <a class="btn btn-primary" href="#/bag">View Bag (${c.item_count})</a>
      <button type="button" class="btn btn-secondary" data-new-design>Customize Another ${product.kind === "bone" ? "Tag" : product.kind === "disc" ? "Keychain" : "Necklace"}</button>
    </div>`;
}

export function offerMarkup(tagDesign, state = {}) {
  const key = getProduct("portrait-keychain");
  const includeName = state.includeName ?? !!(tagDesign.text.name || "").trim();
  const preview = matchingKeychainDesign(tagDesign, { finish: state.finish, includeName });
  const price = findVariant(key, preview.options)?.price;
  const finishes = key.optionValues.finish.filter((f) => optionState(key, preview.options, "finish", f.id).available);
  const name = (tagDesign.text.name || "").trim();
  if (state.added) {
    return html`<div class="offer offer-done" role="status">${ICON.check}<p><strong>Matching keychain added.</strong> Same photo, no phone number.</p></div>`;
  }
  return html`<section class="offer" aria-labelledby="offer-h">
    <div class="offer-art">${raw(pieceSVG({ product: key, design: preview, side: "front", label: "Layout preview of the matching keychain front" }))}</div>
    <div class="offer-body">
      <h2 id="offer-h">Add a matching keychain?</h2>
      <p class="offer-opts">${measure(optionSummary(key, preview.options))}</p>
      <p>The same face, on your keys. We reuse this photo and fit it to the round disc. Your phone number isn’t added.</p>
      ${finishes.length > 1
        ? html`<fieldset class="opt-group inline">
        <legend class="visually-hidden">Keychain finish</legend>
        <div class="chips">
          ${finishes.map(
            (f) => html`<label class="choice"><input type="radio" name="offer-finish" value="${f.id}" ${f.id === preview.options.finish ? "checked" : ""} data-offer-finish> <span class="swatch-dot sm" style="background:${f.swatch}" aria-hidden="true"></span><span>${f.name}</span></label>`
          )}
        </div>
      </fieldset>`
        : ""}
      ${name ? html`<label class="check"><input type="checkbox" data-offer-name ${includeName ? "checked" : ""}> <span>Engrave “${name}” ${templateFor(key, preview.options).front.name ? "under the portrait" : "on the back"}</span></label>` : ""}
      <p class="offer-price"><strong>+ ${money(price)}</strong> ${shipChip(preview.options.tier)} ${STORE.mode.demo ? html`<span class="demo-label">${STORE.mode.demoLabel}</span>` : ""}</p>
      <p class="small muted">${previewNote(tagDesign)}</p>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" data-offer-add>Add Matching Keychain</button>
        <button type="button" class="btn btn-tertiary" data-offer-customize>Adjust It First</button>
        <button type="button" class="btn btn-tertiary" data-offer-skip>No Thanks</button>
      </div>
      <div class="form-alert" role="alert" data-offer-error hidden></div>
    </div>
  </section>`;
}

/** Wire an offer block. `tagLineKey` is the bag line the keychain matches. */
export function bindOffer(container, tagLineKey, { onDone, navigate } = {}) {
  const st = {};
  const rerender = () => {
    const line = cart.getLine(tagLineKey);
    if (!line) return;
    container.innerHTML = offerMarkup(line.design, st).s;
  };
  container.addEventListener("change", (e) => {
    if (e.target.matches("[data-offer-finish]")) st.finish = e.target.value;
    if (e.target.matches("[data-offer-name]")) st.includeName = e.target.checked;
    rerender();
    container.querySelector(e.target.matches("[data-offer-finish]") ? `[data-offer-finish][value="${st.finish}"]` : "[data-offer-name]")?.focus();
  });
  container.addEventListener("click", async (e) => {
    const line = cart.getLine(tagLineKey);
    if (!line) return;
    if (e.target.closest("[data-offer-skip]")) {
      container.innerHTML = "";
      announce("Matching keychain skipped.");
      onDone?.("skip");
      return;
    }
    if (e.target.closest("[data-offer-customize]")) {
      startMatchingDraft(line.design, { finish: st.finish, includeName: st.includeName ?? !!line.design.text.name });
      (navigate || ((h) => (location.hash = h)))("#/products/portrait-keychain/customize/photo");
      return;
    }
    const btn = e.target.closest("[data-offer-add]");
    if (!btn || btn.getAttribute("aria-busy") === "true") return;
    btn.setAttribute("aria-busy", "true");
    btn.disabled = true;
    try {
      const design = matchingKeychainDesign(line.design, { finish: st.finish, includeName: st.includeName ?? !!line.design.text.name });
      design.confirmed = true;
      if (!st.designId) st.designId = design.designId;
      design.designId = st.designId; // idempotent across double clicks
      await cart.addLine(design, { relation: { type: "matching", sourceDesignId: line.design.designId } });
      track("add_matching_item", { product_handle: "portrait-keychain", finish: design.options.finish, value_cents: findVariant(getProduct("portrait-keychain"), design.options)?.price });
      st.added = true;
      rerender();
      announce("Matching keychain added to your bag.");
      onDone?.("added");
    } catch (err) {
      const el = container.querySelector("[data-offer-error]");
      if (el) {
        el.hidden = false;
        el.textContent = err.message;
      }
      btn.disabled = false;
      btn.removeAttribute("aria-busy");
    }
  });
}

/* ---- bottom bar */
/** The small line under the price: how it adds up, free shipping where it applies, and that it is a demo. */
const barSub = (price, qty, tier) => [qty > 1 ? `${qty} × ${money(price)}` : STORE.mode.demo ? "Demo price" : "", shippingNote(tier)].filter(Boolean).map((s) => s.replaceAll(" ", "\u00a0")).join(" · ");

function bar(product, d, idx) {
  const des = d.design;
  const price = unitPrice(product, des);
  const qty = idx === 3 ? d.qty || 1 : 1;
  const editing = d.mode === "edit";
  const already = d.addedKey && d.mode === "new";
  const backHref = idx === 0 ? (editing ? "#/bag" : `#/products/${product.handle}`) : `#/products/${product.handle}/customize/${STEPS[idx - 1].id}`;
  let primary;
  if (idx < 3) primary = html`<button type="button" class="btn btn-primary" data-next>Continue<span class="visually-hidden"> to ${STEPS[idx + 1].short}</span></button>`;
  else if (already) primary = html`<a class="btn btn-primary" href="#/bag">View Bag</a>`;
  else primary = html`<button type="button" class="btn btn-primary" data-add aria-disabled="${des.confirmed ? "false" : "true"}" aria-describedby="add-why">${editing ? "Save Changes" : "Add to Bag"}</button>`;
  return html`<div class="cz-bar" data-bar>
    <div class="wrap bar-row">
      <div class="bar-price">
        <span class="bar-amount" data-bar-amount>${price == null ? "—" : money(price * qty)}</span>
        <span class="bar-sub">${barSub(price, qty, des.options.tier)}</span>
      </div>
      <div class="bar-actions">
        <a class="btn btn-secondary" href="${backHref}">${idx === 0 && editing ? "Cancel" : "Back"}</a>
        ${primary}
      </div>
    </div>
    ${idx === 3 && !already ? html`<p class="bar-why ${des.confirmed ? "is-hidden" : ""}" id="add-why">${des.confirmed ? "Ready." : "Tick the box above to confirm the design first."}</p>` : ""}
  </div>`;
}

/* ------------------------------------------------------------------ behaviour */

export function bindCustomizer(root, handle, ctx) {
  const product = getProduct(handle);
  const d = getDraft(handle);
  const step = ctx.step;
  const nav = (h) => (location.hash = h);

  // preview side + original colors
  const refreshPreview = () => {
    const box = $("[data-preview]", root);
    if (box) box.innerHTML = previewFaces(product, d, { safe: step === "photo" || step === "personalize", side: box.dataset.side }).s;
    const mini = $("[data-mini]", root);
    if (mini) mini.innerHTML = pieceSVG({ product, design: d.design, side: "front", color: d.colorPhoto });
  };
  const setSide = (side) => {
    d.side = side;
    setFlip($("[data-preview]", root), side);
    $$("[data-side-btn]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sideBtn === side)));
  };
  $$("[data-side-btn]", root).forEach((b) => b.addEventListener("click", () => setSide(b.dataset.sideBtn)));
  $("[data-color-photo]", root)?.addEventListener("change", (e) => {
    d.colorPhoto = e.target.checked;
    refreshPreview();
  });
  $("[data-cancel-edit]", root)?.addEventListener("click", () => resetDraft(handle));

  // step 1
  $("[data-cz-options]", root)?.addEventListener("change", (e) => {
    const input = e.target.closest("[data-opt]");
    if (!input) return;
    setOption(d, product, input.dataset.opt, input.value);
    $("[data-cz-options]", root).innerHTML = optionPickers(product, d.design.options, { name: "cz" }).s;
    const cd = $("[data-chain-diagram]", root);
    if (cd) cd.innerHTML = chainDiagram(d.design.options.chain).s;
    $("[data-same-price]", root).innerHTML = html`${samePrice(product, d.design.options)}`.s;
    refreshPreview();
    updateBar();
    $(`[data-opt="${input.dataset.opt}"][value="${input.value}"]`, root)?.focus();
  });

  // step 2: photo intake
  const showPhotoError = (msg) => {
    const el = $("[data-photo-error]", root);
    if (!el) return;
    el.hidden = !msg;
    el.innerHTML = msg ? html`${ICON.alert}<span>${msg}</span>`.s : "";
  };
  const acceptFile = async (file) => {
    showPhotoError("");
    const busy = $(".dropzone, .crop-wrap", root);
    busy?.setAttribute("aria-busy", "true");
    try {
      const r = await intake(file);
      const id = addPhoto({ blob: r.blob, width: r.width, height: r.height, type: "image/jpeg", source: "upload", originalWidth: r.original.width, originalHeight: r.original.height, warnings: r.warnings, convertedFrom: r.convertedFrom });
      const crop = clamp({ width: r.width, height: r.height }, r.orientation === "landscape" ? { cx: 0.5, cy: 0.45, zoom: 1.1 } : defaultCrop());
      setDraftPhoto(d, id, crop);
      track("photo_added", { product_handle: handle, source: "upload" });
      ctx.rerender();
      announce("Photo added. Adjust the position if you need to.");
      $("[data-crop-stage]", root)?.focus();
    } catch (err) {
      busy?.removeAttribute("aria-busy");
      showPhotoError(err instanceof PhotoError ? err.message : "This photo couldn’t be opened. Try another copy of the photo.");
    }
  };
  $$("[data-file]", root).forEach((input) =>
    input.addEventListener("change", () => {
      const f = input.files?.[0];
      input.value = "";
      if (f) acceptFile(f);
    })
  );
  const dz = $("[data-dropzone]", root);
  if (dz) {
    dz.addEventListener("dragover", (e) => {
      e.preventDefault();
      dz.classList.add("is-over");
    });
    dz.addEventListener("dragleave", () => dz.classList.remove("is-over"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("is-over");
      const f = e.dataTransfer?.files?.[0];
      if (f) acceptFile(f);
    });
  }
  $$("[data-sample]", root).forEach((b) =>
    b.addEventListener("click", () => {
      const which = b.dataset.sample;
      const id = SAMPLES[which]();
      const meta = SAMPLE.photo;
      const p = getPhoto(id);
      Object.assign(p, { label: meta.label, credit: meta.credit, warnings: sizeWarnings(p.width, p.height) });
      setDraftPhoto(d, id, clamp(p, meta.crop));
      track("photo_added", { product_handle: handle, source: "sample" });
      ctx.rerender();
      announce(`Sample photo added: ${meta.label}.`);
      $("[data-crop-stage]", root)?.focus();
    })
  );
  $("[data-remove-photo]", root)?.addEventListener("click", () => {
    setDraftPhoto(d, null);
    ctx.rerender();
    announce("Photo removed.");
    $("[data-file]", root)?.closest("label")?.querySelector("input")?.focus();
  });

  // crop
  const stage = $("[data-crop-stage]", root);
  const cropImg = $("[data-crop-img]", root);
  function updateCropUI() {
    const photo = getPhoto(d.design.photoId);
    if (!stage || !photo) return;
    // circle diameter is 80% of the stage
    const L = layout(photo, d.design.crop, 0.8);
    cropImg.style.cssText = `left:${((0.1 + L.x) * 100).toFixed(3)}%;top:${((0.1 + L.y) * 100).toFixed(3)}%;width:${(L.w * 100).toFixed(3)}%;height:${(L.h * 100).toFixed(3)}%;`;
    const z = $("[data-zoom]", root);
    if (z) {
      z.value = d.design.crop.zoom;
      z.setAttribute("aria-valuetext", `${Math.round(d.design.crop.zoom * 100)} percent`);
    }
  }
  const applyCrop = (crop) => {
    const photo = getPhoto(d.design.photoId);
    d.design.crop = clamp(photo, crop);
    changed(d);
    updateCropUI();
    refreshPreview();
  };
  if (stage) {
    updateCropUI();
    let drag = null;
    stage.addEventListener("pointerdown", (e) => {
      drag = { x: e.clientX, y: e.clientY };
      stage.setPointerCapture(e.pointerId);
      stage.classList.add("is-dragging");
    });
    stage.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const D = stage.clientWidth * 0.8;
      const photo = getPhoto(d.design.photoId);
      const dx = (e.clientX - drag.x) / D;
      const dy = (e.clientY - drag.y) / D;
      drag = { x: e.clientX, y: e.clientY };
      d.design.crop = nudge(photo, d.design.crop, dx, dy);
      changed(d);
      updateCropUI();
    });
    const end = () => {
      if (!drag) return;
      drag = null;
      stage.classList.remove("is-dragging");
      refreshPreview();
    };
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    stage.addEventListener("keydown", (e) => {
      const photo = getPhoto(d.design.photoId);
      const s = e.shiftKey ? 0.1 : 0.03;
      const map = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] };
      if (map[e.key]) {
        e.preventDefault();
        d.design.crop = nudge(photo, d.design.crop, ...map[e.key]);
        changed(d);
        updateCropUI();
        refreshPreview();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        applyCrop({ ...d.design.crop, zoom: d.design.crop.zoom + 0.05 });
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        applyCrop({ ...d.design.crop, zoom: d.design.crop.zoom - 0.05 });
      }
    });
  }
  $("[data-zoom]", root)?.addEventListener("input", (e) => {
    const photo = getPhoto(d.design.photoId);
    d.design.crop = setZoom(photo, d.design.crop, parseFloat(e.target.value));
    changed(d);
    updateCropUI();
    refreshPreview();
  });
  $$("[data-nudge]", root).forEach((b) =>
    b.addEventListener("click", () => {
      const [x, y] = b.dataset.nudge.split(",").map(Number);
      const photo = getPhoto(d.design.photoId);
      d.design.crop = nudge(photo, d.design.crop, x * 0.04, y * 0.04);
      changed(d);
      updateCropUI();
      refreshPreview();
    })
  );
  $("[data-reset-crop]", root)?.addEventListener("click", () => {
    const photo = getPhoto(d.design.photoId);
    const preset = photo.source === "sample" ? SAMPLE.photo.crop : defaultCrop();
    applyCrop(preset);
    announce("Position reset.");
  });

  // step 3: text fields with live fit + validation
  const form = $("[data-text-form]", root);
  const touched = d.touched;
  const tpl = templateFor(product, d.design.options);
  const lineFor = (key) => {
    const t = d.design.text;
    if (product.kind === "bone") {
      if (key === "name") return t.namePlacement === "back" ? tpl.back.lines[1] : tpl.front.name;
      if (key === "phone") return tpl.back.lines[0];
      if (key === "line2") return tpl.back.lines[1];
    }
    if (key === "name") return tpl.front.name;
    if (key === "line1") return tpl.back.lines[0];
    if (key === "line2") return tpl.back.lines[1];
    return null;
  };
  const sideFor = (key) => (key === "name" && !(product.kind === "bone" && d.design.text.namePlacement === "back") ? "front" : "back");
  function updateField(key, { showErrors = false } = {}) {
    const meter = $(`[data-meter="${key}"]`, root);
    const errEl = $(`[data-error="${key}"]`, root);
    const input = $(`[data-input="${key}"]`, root);
    if (!input) return true;
    const v = validateDesign(product, d.design, { photoRequired: false });
    let error = v.errors[key] || "";
    const note = v.notes[key] || "";
    const value = d.design.text[key] || "";
    let meterText = "";
    if (key === "phone") {
      const p = normalizePhone(value);
      if (p.ok) meterText = `Engraves as ${p.formatted}`;
      if (!showErrors && !touched.phone && p.reason !== "chars") error = "";
    } else if (value.trim()) {
      const fit = fitLine(value.trim(), lineFor(key));
      meterText = fit.fits ? `Fits. Uses ${Math.round(fit.ratio * 100)}% of the line.` : "";
    }
    meter.textContent = meterText;
    meter.hidden = !meterText;
    const msg = [error, note].filter(Boolean).join(" ");
    errEl.hidden = !msg;
    errEl.textContent = msg;
    input.setAttribute("aria-invalid", error ? "true" : "false");
    return !error;
  }
  if (form) {
    ["name", "phone", "line1", "line2"].forEach((k) => updateField(k));
    form.addEventListener("input", (e) => {
      const key = e.target.dataset.input;
      if (!key) return;
      d.design.text[key] = e.target.value;
      changed(d);
      updateField(key);
      if (key === "name") updateField("name");
      refreshPreview();
      updateBar();
    });
    form.addEventListener("focusin", (e) => {
      const key = e.target.dataset.input;
      if (key) setSide(sideFor(key));
    });
    form.addEventListener("focusout", (e) => {
      const key = e.target.dataset.input;
      if (!key) return;
      touched[key] = true;
      if (key === "phone") {
        const p = normalizePhone(e.target.value);
        if (p.ok && e.target.value !== p.formatted) {
          e.target.value = p.formatted;
          d.design.text.phone = p.formatted;
        }
      }
      updateField(key, { showErrors: true });
    });
    form.addEventListener("change", (e) => {
      if (!e.target.matches("[data-placement]")) return;
      d.design.text.namePlacement = e.target.value;
      if (e.target.value === "back") d.design.text.line2 = "";
      changed(d);
      const values = { ...d.design.text };
      ctx.rerender({ keepScroll: true });
      $(`[data-placement][value="${values.namePlacement}"]`, root)?.focus();
      setSide(values.namePlacement === "back" ? "back" : "front");
    });
  }

  // step 4: quantity, confirm, sample dialog
  bindQty(root, "cz", () => d.qty || 1, (q) => {
    d.qty = q;
    updateBar();
  });
  $("[data-confirm]", root)?.addEventListener("change", (e) => {
    d.design.confirmed = e.target.checked;
    if (e.target.checked) d.reconfirm = false;
    e.target.closest(".confirm").classList.toggle("is-on", e.target.checked);
    const add = $("[data-add]", root);
    if (add) add.setAttribute("aria-disabled", String(!e.target.checked));
    const why = $("#add-why", root);
    if (why) {
      why.textContent = e.target.checked ? "Ready." : "Tick the box above to confirm the design first.";
      why.classList.toggle("is-hidden", e.target.checked);
    }
    const err = $("[data-review-error]", root);
    if (err && e.target.checked) err.hidden = true;
  });
  const dlg = $("[data-sample-dialog]", root);
  $("[data-open-sample]", root)?.addEventListener("click", () => dlg?.showModal());
  $("[data-close-dialog]", root)?.addEventListener("click", () => dlg?.close());
  dlg?.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close();
  });

  // new design after adding
  $$("[data-new-design]", root).forEach((b) =>
    b.addEventListener("click", () => {
      resetDraft(handle);
      nav(`#/products/${handle}/customize/finish`);
    })
  );

  // offer
  const offer = $("[data-offer]", root);
  if (offer) bindOffer(offer, d.addedKey, { onDone: () => updateBagCount() });

  // bar actions
  $("[data-next]", root)?.addEventListener("click", () => {
    const idx = stepIndex(step);
    if (step === "photo" && !d.design.photoId) {
      showPhotoError("Add a photo to continue, or try a sample photo.");
      $("[data-file]", root)?.focus();
      return;
    }
    if (step === "personalize") {
      ["name", "phone", "line1", "line2"].forEach((k) => (touched[k] = true));
      const v = validateDesign(product, d.design, { photoRequired: false });
      ["name", "phone", "line1", "line2"].forEach((k) => updateField(k, { showErrors: true }));
      if (!v.ok) {
        const first = ["name", "phone", "line1", "line2"].find((k) => v.errors[k]);
        $(`[data-input="${first}"]`, root)?.focus();
        announce("Check the highlighted field.");
        return;
      }
    }
    if (step === "finish") {
      const variant = findVariant(product, d.design.options);
      if (!variant?.available) {
        announce("That combination isn’t available. Choose another option.");
        return;
      }
    }
    nav(`#/products/${handle}/customize/${STEPS[idx + 1].id}`);
  });

  let submitting = false;
  $("[data-add]", root)?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const err = $("[data-review-error]", root);
    if (!d.design.confirmed) {
      err.hidden = false;
      err.innerHTML = html`${ICON.alert}<span>Check both sides, then tick “${product.confirmLabel}”</span>`.s;
      $("[data-confirm]", root)?.focus();
      return;
    }
    const v = validateDesign(product, d.design);
    if (!v.ok) {
      err.hidden = false;
      err.textContent = Object.values(v.errors)[0];
      return;
    }
    if (submitting) return;
    submitting = true;
    btn.setAttribute("aria-busy", "true");
    btn.setAttribute("aria-disabled", "true");
    try {
      if (d.mode === "edit") {
        await cart.updateDesign(d.editKey, d.design);
        const q = d.qty;
        if (q) await cart.setQuantity(d.editKey, q);
        resetDraft(handle);
        sessionFlash("Changes saved. Only this item changed.");
        nav("#/bag");
      } else {
        const { line } = await cart.addLine(d.design, { quantity: d.qty || 1, relation: d.relation });
        if (d.design.photoId) release(d.design.photoId, owner(d)); // line now owns the photo
        d.addedKey = line.key;
        track("add_to_cart", { product_handle: handle, variant_id: findVariant(product, d.design.options)?.id, quantity: line.quantity, value_cents: line.linePrice });
        updateBagCount();
        nav(`#/products/${handle}/customize/added`);
      }
    } catch (ex) {
      err.hidden = false;
      err.textContent = ex.message;
      submitting = false;
      btn.removeAttribute("aria-busy");
      btn.setAttribute("aria-disabled", "false");
    }
  });

  function updateBar() {
    const amt = $("[data-bar-amount]", root);
    if (!amt) return;
    const price = unitPrice(product, d.design);
    const qty = step === "review" ? d.qty || 1 : 1;
    amt.textContent = price == null ? "—" : money(price * qty);
    const sub = amt.nextElementSibling;
    sub.textContent = barSub(price, qty, d.design.options.tier);
  }

  keyboardAware(root);
}

export function bindQty(root, id, get, set) {
  const box = $(`[data-qty="${id}"]`, root);
  if (!box) return;
  const input = $("[data-qty-input]", box);
  const max = maxQuantity();
  const apply = (q) => {
    q = Math.max(1, Math.min(max, Math.round(q) || 1));
    input.value = q;
    box.querySelector('[data-qty-step="-1"]').disabled = q <= 1;
    box.querySelector('[data-qty-step="1"]').disabled = q >= max;
    set(q);
  };
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-qty-step]");
    if (!b) return;
    apply(get() + Number(b.dataset.qtyStep));
    announce(`Quantity ${input.value}`);
  });
  input.addEventListener("change", () => apply(Number(input.value)));
}

/** Hide the sticky bar while the on-screen keyboard is open so it never covers a field. */
function keyboardAware(root) {
  const vv = window.visualViewport;
  const barEl = $("[data-bar]", root);
  if (!vv || !barEl) return;
  const check = () => {
    const active = document.activeElement;
    const typing = active && active.matches("input[type=text], input[type=tel], input[type=number]");
    const kb = typing && vv.height < window.innerHeight * 0.78;
    barEl.classList.toggle("kb-open", !!kb);
  };
  const scope = root.querySelector(".cz") || root;
  vv.addEventListener("resize", check);
  scope.addEventListener("focusin", check);
  scope.addEventListener("focusout", () => setTimeout(check, 50));
}

let flash = "";
export function sessionFlash(msg) {
  flash = msg;
}
export function takeFlash() {
  const m = flash;
  flash = "";
  return m;
}

