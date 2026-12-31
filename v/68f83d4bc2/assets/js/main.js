// App shell and router. Changing pages never reloads: photos and the bag live in this tab's memory. What the addresses look like,
// and why the bag and the customizer keep theirs behind a #, is written down in lib/address.js.
import { render, raw, $, $$, announce } from "./lib/dom.js";
import { PAGES as FILES, partsAt, publicHref, publicLinks } from "./lib/address.js";
import { shell, updateBagCount } from "./views/layout.js";
import { renderHome, bindHome } from "./views/home.js";
import { getProduct } from "./api/catalog.js";
import { getCart, subscribe, dropUndo } from "./api/cart.js";
import { hasUnsavedWork } from "./state.js";
import { STORE } from "./config/store.js";

// The home page is part of the first download. Every other page is fetched when it is needed, or as soon as the browser is idle.
const PAGES = {
  product: () => import("./views/product.js"),
  customizer: () => import("./views/customizer.js"),
  bag: () => import("./views/bag.js"),
  info: () => import("./views/info.js"),
};
const loaded = {};
const need = async (name) => (loaded[name] ??= await PAGES[name]());

const app = document.getElementById("app");
const root = document.baseURI; // the front page's address, held still by boot.js
const canonical = $('link[rel="canonical"]');
const file = location.pathname.slice(new URL(root).pathname.length).replace(/index\.html$/, ""); // "help/", or nothing on the front page
const site = canonical?.href.slice(0, canonical.href.length - file.length); // the public address, as the build wrote it
const built = !!document.getElementById("main"); // the build has put this file's page into it
if (!built) render(app, raw(publicLinks(shell().s)));
const main = document.getElementById("main");
let first = true;
let seen = ""; // the address that was drawn last
const ownPage = built && !location.hash.startsWith("#/"); // what stands in the file is what was asked for
let lastPath = null;
const ctx = { step: null, demoResult: null, rerender: null };

/** What the address bar asks for. A "#/…" address moves to where it belongs: the page's own address, or the front page for the visitor's own. */
function parse() {
  const parts = partsAt(location, root) || ["not-found"];
  if (location.hash.startsWith("#/")) {
    const to = new URL(publicHref(location.hash), root);
    to.search = location.search;
    if (to.href !== location.href) history.replaceState(history.state, "", to);
  }
  seen = location.href;
  return parts;
}

/** Which file draws this address. Unknown addresses go to the "not found" page in info.js. */
function pageFor(parts) {
  if (!parts.length) return "home";
  if (parts[0] === "bag" && (!parts[1] || parts[1] === "review")) return "bag";
  if (parts[0] === "products" && getProduct(parts[1])) return parts[2] === "customize" ? "customizer" : parts[2] ? "info" : "product";
  return "info";
}

let visit = 0;
/** Runs in one go when the page's file is there already (always true for a page that redraws itself). */
async function route(opts = {}) {
  const parts = parse();
  const page = pageFor(parts);
  const mine = ++visit;
  if (page !== "home" && !loaded[page]) {
    try {
      await need(page);
    } catch {
      if (mine === visit) showLoadError();
      return;
    }
    if (mine !== visit) return; // another link was followed in the meantime
  }
  show(parts, loaded[page], opts);
}

function showLoadError() {
  render(main, `<div class="wrap section"><h1 tabindex="-1">This page didn’t load.</h1><p>Check your connection, then try again.</p><p><button type="button" class="btn btn-primary" data-retry>Try Again</button></p></div>`);
  document.documentElement.classList.remove("opening");
  $("[data-retry]", main).addEventListener("click", () => location.reload());
  $("h1", main).focus({ preventScroll: true });
  lastPath = null;
}

function show(parts, page, { keepScroll = false } = {}) {
  const path = parts.join("/");
  const sameView = path === lastPath;
  let view = null;
  let bind = () => {};
  let title = STORE.brand.name;
  let scrollTarget = null;

  if (parts.length === 0) {
    view = renderHome();
    bind = bindHome;
    title = FILES.get("");
  } else if (parts[0] === "products" && parts[1]) {
    const handle = parts[1];
    const product = getProduct(handle);
    if (product && parts[2] === "customize") {
      view = page.renderCustomizer(handle, parts[3] || "finish", ctx);
      bind = (root) => page.bindCustomizer(root, handle, ctx);
      title = `Customize · ${product.title} · ${STORE.brand.name}`;
    } else if (product && !parts[2]) {
      view = page.renderProduct(handle);
      bind = (root) => page.bindProduct(root, handle);
      title = FILES.get(path);
    }
  } else if (parts[0] === "bag" && !parts[1]) {
    view = page.renderBag();
    bind = (root) => page.bindBag(root, ctx);
    title = `Bag · ${STORE.brand.name}`;
  } else if (parts[0] === "bag" && parts[1] === "review") {
    if (!sameView) ctx.demoResult = null;
    view = page.renderReviewOrder(ctx);
    bind = (root) => page.bindReviewOrder(root, ctx);
    title = `Review demo order · ${STORE.brand.name}`;
  } else if (parts[0] === "how-it-works") {
    view = page.renderHow();
    title = FILES.get("how-it-works");
  } else if (parts[0] === "help") {
    view = page.renderHelp();
    title = FILES.get("help");
    if (parts[1] && page.HELP_SECTIONS.includes(parts[1])) scrollTarget = parts[1];
  }
  if (!view) {
    view = page.renderNotFound();
    title = `Page not found · ${STORE.brand.name}`;
  }
  if (lastPath && !lastPath.startsWith("bag") && parts[0] !== "bag") dropUndo();

  const y = first ? 0 : window.scrollY; // asking for it lays out the page, which is wasted work on the first load
  if (!(first && ownPage)) render(main, raw(publicLinks(view.s)));
  document.documentElement.classList.remove("opening");
  document.title = title;
  if (canonical) canonical.href = site + (FILES.has(path) && path ? `${path}/` : parts[0] === "help" ? "help/" : ""); // phones share this address
  if (!first) $('meta[name="theme-color"]', document).content = getComputedStyle(document.documentElement).getPropertyValue(parts.length ? "--bg" : "--hero-1").trim(); // the bar of a phone browser
  bind(main);
  updateNav(parts);
  closeMenus();

  if (scrollTarget) {
    const el = document.getElementById(scrollTarget);
    el?.scrollIntoView({ block: "start" });
    if (!first) el?.focus({ preventScroll: true });
  } else if (keepScroll || (sameView && parts[0] === "help")) {
    window.scrollTo(0, y);
  } else if (!first) {
    window.scrollTo(0, 0);
    $("h1", main)?.focus({ preventScroll: true });
  }
  first = false;
  lastPath = path;
  window.dispatchEvent(new Event("shop:shown"));
}

ctx.rerender = (opts = {}) => {
  const y = window.scrollY;
  const active = document.activeElement?.id;
  route({ keepScroll: true, ...opts });
  window.scrollTo(0, y);
  if (active) document.getElementById(active)?.focus({ preventScroll: true });
};

function updateNav(parts) {
  $$(".primary-nav a, .mobile-menu a").forEach((a) => {
    const to = partsAt(new URL(a.href), root)?.join("/");
    const current = to && parts.join("/").startsWith(to);
    if (current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

/* ---- menu on small screens */
const menuBtn = document.getElementById("menu-btn");
const mobileMenu = document.getElementById("mobile-menu");

function closeMenus() {
  menuBtn.setAttribute("aria-expanded", "false");
  mobileMenu.hidden = true;
}

menuBtn.addEventListener("click", () => {
  const open = menuBtn.getAttribute("aria-expanded") !== "true";
  menuBtn.setAttribute("aria-expanded", String(open));
  mobileMenu.hidden = !open;
  if (open) mobileMenu.querySelector("a")?.focus();
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || menuBtn.getAttribute("aria-expanded") !== "true") return;
  closeMenus();
  menuBtn.focus();
});

/* ---- glass header only once content scrolls beneath it */
const hdr = document.getElementById("site-header");
const onScroll = () => hdr.classList.toggle("is-scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });

/* ---- warn before a refresh would drop photos or the bag */
window.addEventListener("beforeunload", (e) => {
  if (getCart().items.length || hasUnsavedWork()) {
    e.preventDefault();
    e.returnValue = "";
  }
});

/* ---- skip link: move focus without touching the hash, which the router owns */
document.querySelector(".skip-link")?.addEventListener("click", (e) => {
  e.preventDefault();
  main.focus();
});

/* ---- a double tap is one wish: when the page has changed by the second tap, that one would press whatever has slid under the finger, so it
        doesn't count. Pressing the same control twice still does. Safari on a phone calls every tap a first one: there the time between them decides.
        It has to be the time of the touches. Safari stamps a click when it gets round to it, which on a slow phone is long after the finger. */
let tap = { on: null, at: 0, x: 0, y: 0 };
let byTouch = false, touched = null;
window.addEventListener("pointerdown", (e) => { byTouch = e.pointerType === "touch"; touched = byTouch ? e.timeStamp : null; }, true);
window.addEventListener("click", (e) => {
  const on = e.target.closest?.("label")?.control || e.target.closest?.("a, button, input, select, textarea, summary");
  const at = touched ?? e.timeStamp; // no touch before it: a key, or a screen reader
  touched = null;
  const second = e.detail > 1 || (byTouch && at - tap.at < 400 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 30);
  if (!second) tap = { on, at, x: e.clientX, y: e.clientY };
  else if (on && on !== tap.on) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}, true);

/* ---- links to our own pages open here, without loading the page anew: that would drop the photos and the bag */
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute("download")) return;
  const to = new URL(a.href);
  if (to.origin !== location.origin || !partsAt(to, root)) return;
  if (to.href === location.href && to.hash) return; // the browser scrolls there again
  e.preventDefault();
  if (to.href !== location.href) history.pushState(null, "", to);
  window.dispatchEvent(new Event("shop:go"));
});

subscribe(updateBagCount);
const turned = () => location.href !== seen && route(); // Back, Forward and a changed # report themselves twice
window.addEventListener("popstate", turned);
window.addEventListener("hashchange", turned);
window.addEventListener("shop:go", () => route());
route();
updateBagCount();
announce("");

/* ---- once the first page is up and the browser has nothing to do, get the other pages ready */
const whenIdle = window.requestIdleCallback || ((fn) => setTimeout(fn, 300));
const fetchRest = () => setTimeout(() => whenIdle(() => {
  Object.keys(PAGES).forEach((name) => need(name).catch(() => {}));
  if (!navigator.connection?.saveData && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    import("./companion.js").catch(() => {}); // optional even if the connection drops
  }
}), 1200);
if (document.readyState === "complete") fetchRest();
else window.addEventListener("load", fetchRest, { once: true });
