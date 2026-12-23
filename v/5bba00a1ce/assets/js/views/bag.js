import { html, raw, $, $$, announce } from "../lib/dom.js";
import * as cart from "../api/cart.js";
import { getProduct, optionSummary, shippingNote } from "../api/catalog.js";
import { shipChip } from "./media.js";
import { money, measure } from "../lib/format.js";
import { STORE } from "../config/store.js";
import { pieceSVG, describeSide, previewNote } from "./preview.js";
import { engravingSummary } from "../lib/engraving.js";
import { qtyStepper, bindQty, offerMarkup, bindOffer, takeFlash } from "./customizer.js";
import { startEdit } from "../state.js";
import { ICON, updateBagCount } from "./layout.js";
import { track } from "../lib/track.js";
import { stats } from "../lib/photo-store.js";

function optionText(line) {
  return measure(optionSummary(getProduct(line.productHandle), line.design.options));
}

function relationText(line, items) {
  if (line.relation?.type !== "matching") return "";
  const src = items.find((i) => i.design.designId === line.relation.sourceDesignId);
  if (src) return html`<p class="relation">Matches your ${src.title}${src.design.text.name ? html` for ${src.design.text.name}` : ""}. Same photo, no phone number.</p>`;
  return html`<p class="relation">Uses the same photo as a tag you removed. This keychain is unchanged.</p>`;
}

/** Shipping and tax for what is in the bag. Free for some engraving styles, not decided for the others, and nothing is made up. */
function shippingRows(items) {
  const free = items.filter((l) => shippingNote(l.design.options.tier)).length;
  const said = free === items.length ? "Free" : free ? html`<span class="nb">Free for Relief.</span> <span class="nb">Not set yet for Line</span>` : "Not set yet";
  return html`<div><dt>Shipping</dt><dd data-shipping>${said}</dd></div>
          <div><dt>Tax</dt><dd>Not calculated in this demo</dd></div>`;
}

export function renderBag() {
  const c = cart.getCart();
  const flash = takeFlash();
  if (!c.items.length) {
    return html`<div class="wrap narrow bag">
      <h1 tabindex="-1">Your bag is empty.</h1>
      ${c.canUndo ? undoBar(c) : ""}
      <p class="lede">Start with a photo of your pet. You’ll see both sides before anything goes in your bag.</p>
      <div class="btn-row">
        <a class="btn btn-primary" href="#/products/portrait-keychain">Shop Keychains</a>
        <a class="btn btn-secondary" href="#/products/portrait-necklace">Shop Necklaces</a>
        <a class="btn btn-secondary" href="#/products/portrait-id-tag">Shop Pet ID Tags</a>
      </div>
    </div>`;
  }
  return html`<div class="wrap bag">
    <h1 tabindex="-1">Bag</h1>
    ${flash ? html`<div class="notice notice-ok" role="status">${ICON.check}<p>${flash}</p></div>` : ""}
    ${c.canUndo ? undoBar(c) : ""}
    <p class="session-note">${ICON.info} Your bag and photos are kept only in this browser tab. Refreshing or closing it clears them.</p>
    <div class="bag-grid">
      <ul class="bag-lines" aria-label="Items in your bag">
        ${c.items.map((l) => lineMarkup(l, c.items))}
      </ul>
      <aside class="summary" aria-labelledby="sum-h">
        <h2 id="sum-h" class="h-small">Summary</h2>
        <dl>
          <div><dt>Items</dt><dd>${c.item_count}</dd></div>
          <div><dt>Subtotal</dt><dd data-subtotal>${money(c.total_price)}</dd></div>
          ${shippingRows(c.items)}
        </dl>
        ${STORE.mode.demo ? html`<p class="demo-label block">${STORE.mode.demoLabel}</p>` : ""}
        <a class="btn btn-primary btn-block" href="#/bag/review">Review Demo Order</a>
        <p class="small muted center">No order is created and no payment is taken.</p>
        <ul class="promises"><li>${STORE.promises.artwork}</li><li>${STORE.promises.timing}</li></ul>
      </aside>
    </div>
  </div>`;
}

function undoBar(c) {
  return html`<div class="notice" role="status">${ICON.info}<p>Removed ${c.lastRemovedTitle}. <button type="button" class="text-link as-link" data-undo>Undo</button></p></div>`;
}

function lineMarkup(l, items) {
  const product = getProduct(l.productHandle);
  const rows = engravingSummary(product, l.design);
  return html`<li class="bag-line" data-line="${l.key}">
    <div class="line-thumb">${raw(pieceSVG({ product, design: l.design, side: "front", label: describeSide(product, l.design, "front") }))}</div>
    <div class="line-body">
      <div class="line-top">
        <h2 class="line-title">${l.title}</h2>
        <p class="line-total" data-line-total>${money(l.linePrice)}</p>
      </div>
      <p class="line-opts">${optionText(l)}</p>
      <dl class="line-eng">${rows.map((r) => html`<div><dt>${r.label}</dt><dd>${r.value}</dd></div>`)}</dl>
      ${relationText(l, items)}
      <div class="line-controls">
        <span class="visually-hidden" id="q-${l.key}">Quantity for ${l.title}</span>
        ${qtyStepper(l.key, l.quantity, `q-${l.key}`)}
        <span class="unit small muted">${money(l.unitPrice)} each</span>${shipChip(l.design.options.tier)}
      </div>
      <div class="line-actions">
        <button type="button" class="text-link as-link" data-view="${l.key}">View Both Sides</button>
        <button type="button" class="text-link as-link" data-edit="${l.key}">Edit</button>
        <button type="button" class="text-link as-link danger" data-remove="${l.key}">Remove<span class="visually-hidden"> ${l.title}</span></button>
        ${product.kind === "bone" && l.design.photoId && !items.some((i) => i.relation?.sourceDesignId === l.design.designId)
          ? html`<button type="button" class="text-link as-link" data-match="${l.key}">Add Matching Keychain</button>`
          : ""}
      </div>
      <div data-offer-slot="${l.key}"></div>
    </div>
  </li>`;
}

export function bindBag(root, ctx) {
  const c = cart.getCart();
  c.items.forEach((l) =>
    bindQty(root, l.key, () => cart.getLine(l.key)?.quantity || 1, async (q) => {
      const upd = await cart.setQuantity(l.key, q);
      const li = $(`[data-line="${l.key}"]`, root);
      $("[data-line-total]", li).textContent = money(upd.linePrice);
      $("[data-subtotal]", root).textContent = money(cart.getCart().total_price);
      updateBagCount();
    })
  );
  const scope = root.firstElementChild; // fresh element each render, so listeners never pile up
  scope?.addEventListener("click", async (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.remove) {
      const removed = await cart.removeLine(t.dataset.remove);
      if (!removed) return;
      track("remove_from_cart", { product_handle: removed.productHandle });
      updateBagCount();
      ctx.rerender();
      announce(`Removed ${removed.title}. Undo is available.`);
      ($("[data-undo]", root) || $("h1", root))?.focus();
    } else if (t.matches("[data-undo]")) {
      await cart.undoRemove();
      updateBagCount();
      ctx.rerender();
      announce("Item restored.");
      $("h1", root)?.focus();
    } else if (t.dataset.edit) {
      const d = startEdit(t.dataset.edit);
      if (d) location.hash = `#/products/${d.design.productHandle}/customize/review`;
    } else if (t.dataset.view) {
      openViewer(t.dataset.view);
    } else if (t.dataset.match) {
      const slot = $(`[data-offer-slot="${t.dataset.match}"]`, root);
      const line = cart.getLine(t.dataset.match);
      slot.innerHTML = offerMarkup(line.design).s;
      t.hidden = true;
      bindOffer(slot, t.dataset.match, {
        onDone: (r) => {
          updateBagCount();
          if (r === "added") setTimeout(() => ctx.rerender(), 900);
          if (r === "skip") t.hidden = false;
        },
      });
      slot.querySelector("h2")?.setAttribute("tabindex", "-1");
      slot.querySelector("h2")?.focus();
    }
  });
}

function openViewer(key) {
  const line = cart.getLine(key);
  if (!line) return;
  const product = getProduct(line.productHandle);
  let dlg = document.getElementById("viewer");
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.id = "viewer";
    dlg.className = "sheet";
    dlg.setAttribute("aria-labelledby", "viewer-h");
    document.body.append(dlg);
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-close-dialog]")) dlg.close();
    });
  }
  dlg.innerHTML = html`<div class="sheet-head"><h2 id="viewer-h">${line.title}</h2><button type="button" class="icon-btn" data-close-dialog aria-label="Close">${ICON.close}</button></div>
    <div class="viewer-sides">
      <figure>${raw(pieceSVG({ product, design: line.design, side: "front", label: describeSide(product, line.design, "front") }))}<figcaption>Front</figcaption></figure>
      <figure>${raw(pieceSVG({ product, design: line.design, side: "back", label: describeSide(product, line.design, "back") }))}<figcaption>Back</figcaption></figure>
    </div>
    <p class="small muted">${previewNote(line.design)}</p>`.s;
  dlg.showModal();
}

/* ---------------------------------------------------------------- demo order review */

export function renderReviewOrder(ctx) {
  const c = cart.getCart();
  if (!c.items.length) {
    return html`<div class="wrap narrow plain"><h1 tabindex="-1">Nothing to review</h1><p>Your bag is empty.</p><a class="btn btn-primary" href="#/products/portrait-keychain">Shop Keychains</a></div>`;
  }
  const result = ctx.demoResult;
  return html`<div class="wrap narrow plain review-order">
    <p class="eyebrow">Demo</p>
    <h1 tabindex="-1">Review demo order</h1>
    <p class="lede">Check every item one last time. This is a prototype: nothing is sent, charged or made.</p>
    <ol class="review-lines">
      ${c.items.map((l) => {
        const product = getProduct(l.productHandle);
        return html`<li>
          <div class="review-sides" aria-hidden="false">
            ${raw(pieceSVG({ product, design: l.design, side: "front", label: describeSide(product, l.design, "front") }))}
            ${raw(pieceSVG({ product, design: l.design, side: "back", label: describeSide(product, l.design, "back") }))}
          </div>
          <div>
            <h2 class="line-title">${l.title}</h2>
            <p class="line-opts">${optionText(l)} · Qty ${l.quantity} · ${money(l.unitPrice)} each ${shipChip(l.design.options.tier)}</p>
            <dl class="line-eng">${engravingSummary(product, l.design).map((r) => html`<div><dt>${r.label}</dt><dd>${r.value}</dd></div>`)}</dl>
            <p class="line-total">${money(l.linePrice)}</p>
          </div>
        </li>`;
      })}
    </ol>
    <dl class="totals">
      <div><dt>Subtotal</dt><dd>${money(c.total_price)}</dd></div>
      ${shippingRows(c.items)}
    </dl>
    ${STORE.mode.demo ? html`<p class="demo-label block">${STORE.mode.demoLabel}</p>` : ""}
    <div class="btn-row">
      <button type="button" class="btn btn-primary" data-run-demo ${result ? html`aria-disabled="true"` : ""}>${result ? "Demo Review Finished" : "Finish Demo Review"}</button>
      ${result ? "" : html`<a class="btn btn-secondary" href="#/bag">Back to Bag</a>`}
    </div>
    <p class="small muted">Checkout is turned off in this prototype.</p>
    ${result
      ? html`<section class="demo-result" role="status" aria-labelledby="dr-h" tabindex="-1" data-demo-result>
          <h2 id="dr-h">Demo complete. No order was created.</h2>
          <p>Nothing was charged, and no photo or text left this device.</p>
          <dl>
            <div><dt>Line items checked</dt><dd>${result.lines}</dd></div>
            <div><dt>Design IDs</dt><dd>${result.designs}</dd></div>
            <div><dt>Demo subtotal</dt><dd>${money(result.total)}</dd></div>
            <div><dt>Uploaded photos held in this tab</dt><dd>${result.photos}</dd></div>
            <div><dt>Network uploads</dt><dd>0</dd></div>
            <div><dt>Payments</dt><dd>0</dd></div>
          </dl>
          <a class="btn btn-secondary" href="#/bag">Back to Bag</a>
        </section>`
      : ""}
  </div>`;
}

export function bindReviewOrder(root, ctx) {
  let busy = false;
  $("[data-run-demo]", root)?.addEventListener("click", (e) => {
    if (busy || ctx.demoResult) return;
    busy = true;
    e.currentTarget.setAttribute("aria-disabled", "true");
    const c = cart.getCart();
    ctx.demoResult = { lines: c.items.length, designs: new Set(c.items.map((i) => i.design.designId)).size, total: c.total_price, photos: stats().uploads };
    track("review_demo_order", { line_count: c.items.length, value_cents: c.total_price });
    ctx.rerender();
    $("[data-demo-result]", root)?.focus();
  });
}
