// App shell and hash router. Hash routes keep every page directly linkable on any static
// host (and inside a private preview) while photos and the bag stay in this tab's memory.
import { render, $, $$, announce } from "./lib/dom.js";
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
const built = !!document.getElementById("main"); // the build has put the home page into index.html
if (!built) render(app, shell());
const main = document.getElementById("main");
let first = true;
let lastPath = null;
const ctx = { step: null, demoResult: null, rerender: null };

function parse() {
  const raw = location.hash.replace(/^#/, "") || "/";
  const parts = raw.split("?")[0].split("/").filter(Boolean);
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
    title = `${STORE.brand.name} · Custom pet portraits engraved in metal`;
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
      title = `${product.seoTitle} · ${STORE.brand.name}`;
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
    title = `How it works · ${STORE.brand.name}`;
  } else if (parts[0] === "help") {
    view = page.renderHelp();
    title = `Help · ${STORE.brand.name}`;
    if (parts[1] && page.HELP_SECTIONS.includes(parts[1])) scrollTarget = parts[1];
  }
  if (!view) {
    view = page.renderNotFound();
    title = `Page not found · ${STORE.brand.name}`;
  }
  if (lastPath && !lastPath.startsWith("bag") && parts[0] !== "bag") dropUndo();

  const y = first ? 0 : window.scrollY; // asking for it lays out the page, which is wasted work on the first load
  if (!(first && built && !parts.length)) render(main, view);
  document.documentElement.classList.remove("opening");
  document.title = title;
  $('meta[name="theme-color"]', document).content = parts.length ? "#fcf4f1" : "#211b13"; // the bar of a phone browser: dark above the dark opening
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
    const href = a.getAttribute("href").replace(/^#\//, "");
    const current = href && parts.join("/").startsWith(href);
    if (current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

/* ---- header menus */
const forYouBtn = document.getElementById("for-you-btn");
const forYouMenu = document.getElementById("for-you-menu");
const menuBtn = document.getElementById("menu-btn");
const mobileMenu = document.getElementById("mobile-menu");

function closeMenus() {
  forYouBtn.setAttribute("aria-expanded", "false");
  forYouMenu.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
  mobileMenu.hidden = true;
}

forYouBtn.addEventListener("click", () => {
  const open = forYouBtn.getAttribute("aria-expanded") !== "true";
  forYouBtn.setAttribute("aria-expanded", String(open));
  forYouMenu.hidden = !open;
});
menuBtn.addEventListener("click", () => {
  const open = menuBtn.getAttribute("aria-expanded") !== "true";
  menuBtn.setAttribute("aria-expanded", String(open));
  mobileMenu.hidden = !open;
  if (open) mobileMenu.querySelector("a")?.focus();
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (forYouBtn.getAttribute("aria-expanded") === "true") {
    closeMenus();
    forYouBtn.focus();
  } else if (menuBtn.getAttribute("aria-expanded") === "true") {
    closeMenus();
    menuBtn.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".has-menu")) {
    forYouBtn.setAttribute("aria-expanded", "false");
    forYouMenu.hidden = true;
  }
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

subscribe(updateBagCount);
window.addEventListener("hashchange", () => route());
route();
updateBagCount();
announce("");

/* ---- once the first page is up and the browser has nothing to do, get the other pages ready */
const whenIdle = window.requestIdleCallback || ((fn) => setTimeout(fn, 300));
const fetchRest = () => setTimeout(() => whenIdle(() => Object.keys(PAGES).forEach((name) => need(name).catch(() => {}))), 1200);
if (document.readyState === "complete") fetchRest();
else window.addEventListener("load", fetchRest, { once: true });
