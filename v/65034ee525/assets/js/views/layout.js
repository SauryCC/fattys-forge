import { html } from "../lib/dom.js";
import { STORE, PRODUCTS } from "../config/store.js";
import { getCart } from "../api/cart.js";
import { hasPicture, picture } from "./media.js";

export const ICON = {
  bag: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="M6 8h12l-1 12H7L6 8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>`,
  menu: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  close: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  check: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon"><path d="m5 12.5 4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  info: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  alert: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 10v4.5M12 17v.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  up: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><path d="m6 14 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  down: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><path d="m6 10 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  left: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><path d="m14 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  right: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><path d="m10 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  camera: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="13.2" r="3.4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>`,
  photo: html`<svg aria-hidden="true" viewBox="0 0 24 24" class="icon icon-sm"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m4 17 5-5 4 4 2.5-2.5L20 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="15.5" cy="9.5" r="1.5" fill="currentColor"/></svg>`,
};

/** The small drawing beside the shop’s name. Nothing until there is an approved one. */
const mark = (eager = false) => (hasPicture("mark") ? picture("mark", { alt: "", sizes: "36px", eager }) : "");

/** The shop’s name as it is drawn in the logo. The words stay in the page for screen readers and search. */
const name = (eager = false) => (hasPicture("logo") ? html`${picture("logo", { alt: "", sizes: "175px", cls: "logo", eager })}<span class="visually-hidden">${STORE.brand.name}</span>` : STORE.brand.name);

/** The shop’s pages in the order they are offered: the keychain leads. */
const SHOP = ["portrait-keychain", "portrait-necklace", "portrait-id-tag"].map((handle) => [`#/products/${handle}`, PRODUCTS.find((p) => p.handle === handle).navLabel]);

export function protoBar() {
  return html`<div class="proto-bar" role="note">
    <div class="wrap"><strong>Prototype</strong><span aria-hidden="true">·</span><span>${STORE.mode.demoLabel}</span><span aria-hidden="true" class="hide-sm">·</span><span class="hide-sm">Photos stay on this device</span></div>
  </div>`;
}

export function header() {
  return html`<header class="site-header" id="site-header">
    <div class="wrap header-row">
      <a class="wordmark" href="#/" aria-label="${STORE.brand.name} home">${mark(true)}${name(true)}</a>
      <nav class="primary-nav" aria-label="Main">
        <ul>
          ${SHOP.map(([to, text]) => html`<li><a href="${to}">${text}</a></li>`)}
          <li><a href="#/how-it-works">How It Works</a></li>
        </ul>
      </nav>
      <div class="header-actions">
        <a class="bag-link" href="#/bag" id="bag-link">${ICON.bag}<span class="bag-label">Bag</span><span class="bag-count" id="bag-count" hidden></span></a>
        <button type="button" class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="mobile-menu">${ICON.menu}<span class="visually-hidden">Menu</span></button>
      </div>
    </div>
    <div class="mobile-menu" id="mobile-menu" hidden>
      <nav aria-label="Main, mobile" class="wrap">
        <ul>
          ${SHOP.map(([to, text]) => html`<li><a href="${to}">${text}</a></li>`)}
          <li><a href="#/how-it-works">How It Works</a></li>
          <li><a href="#/help">Help</a></li>
        </ul>
      </nav>
    </div>
  </header>`;
}

export function footer() {
  return html`<footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        ${hasPicture("badge") ? html`<div class="footer-badge">${picture("badge", { alt: "", sizes: "132px" })}</div>` : ""}
        <p class="wordmark wordmark-sm">${name()}</p>
        <p>${STORE.promises.base}. Ships to the United States only.</p>
        <p>Prototype for internal review. Not an operating store: no orders are created and no payments are taken.</p>
        <p>Product pictures are 3D renderings unless marked as a real piece. “Real piece” is our photo of a finished keychain, “Customer photo” is one taken by its buyer.</p>
      </div>
      <nav aria-label="Shop">
        <h2 class="footer-h">Shop</h2>
        <ul>
          ${SHOP.map(([to, text]) => html`<li><a href="${to}">${text}</a></li>`)}
        </ul>
      </nav>
      <nav aria-label="Help">
        <h2 class="footer-h">Help</h2>
        <ul>
          <li><a href="#/how-it-works">How It Works</a></li>
          <li><a href="#/help/photo-guide">Photo Guide</a></li>
          <li><a href="#/help/size-and-attaching">Size and Attaching</a></li>
          <li><a href="#/help/processing-and-shipping">Processing and Shipping</a></li>
          <li><a href="#/help/changes-and-returns">Changes and Returns</a></li>
          <li><a href="#/help/privacy">Privacy</a></li>
          <li><a href="#/help/contact">Contact</a></li>
        </ul>
      </nav>
    </div>
  </footer>`;
}

/** The number on the bag in the header. */
export function updateBagCount() {
  const c = getCart();
  const el = document.getElementById("bag-count");
  const link = document.getElementById("bag-link");
  if (!el) return;
  el.hidden = c.item_count === 0;
  el.textContent = c.item_count;
  link?.setAttribute("aria-label", c.item_count ? `Bag, ${c.item_count} item${c.item_count === 1 ? "" : "s"}` : "Bag, empty");
}

/** Everything around a page. Used by main.js in the browser and by scripts/build.mjs, which puts the home page into index.html. */
export function shell(content = "") {
  return html`${protoBar()}${header()}<main id="main" tabindex="-1">${content}</main>${footer()}<div id="live" class="visually-hidden" aria-live="polite"></div>`;
}
