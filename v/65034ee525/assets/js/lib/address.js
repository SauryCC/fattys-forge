// Addresses. The views write every link as "#/products/portrait-keychain", and this file turns that into the real address.
//
//   pages for everyone    products/portrait-keychain/   one HTML file each (scripts/build.mjs), so search engines and shared links work
//   the visitor's own     #/bag, #/products/…/customize/photo   part of the home page's address: what they show exists only in this
//                         tab, so there is nothing to list or share, and nothing after # is ever sent to a server
//
// All links are relative to the shop's front page (<base> in the HTML), so the shop works in any folder of any host.
// "#/…" addresses of pages that have their own file (every link made before December 2026) still work: main.js swaps them.
import { STORE } from "../config/store.js";
import { SEO } from "../config/seo.js";

/** Pages with a file of their own, and their titles. */
export const PAGES = new Map(Object.entries(SEO.pages).map(([page, { title }]) => [page, `${title} · ${STORE.brand.name}`]));

/** "#/help/photo-guide" → "help/#photo-guide", "#/" → "./". Addresses without a file stay as they are. */
export function publicHref(hash) {
  const path = hash.replace(/^#\//, "").replace(/\/$/, "");
  if (PAGES.has(path)) return path ? `${path}/` : "./";
  const section = path.match(/^help\/([\w-]+)$/);
  return section ? `help/#${section[1]}` : hash;
}

/** The same for every link in a piece of HTML. */
export const publicLinks = (html) => html.replace(/(<a\b[^>]*?\shref=")(#\/[^"]*)"/g, (_, before, hash) => `${before}${publicHref(hash)}"`);

/** What an address asks for, as a list: ["products", "portrait-keychain"]. null when the shop has no such page. `root` is the front page's URL. */
export function partsAt(url, root) {
  if (url.hash.startsWith("#/")) return url.hash.slice(2).split("?")[0].split("/").filter(Boolean);
  const from = new URL(root).pathname;
  if (!url.pathname.startsWith(from)) return null;
  const path = url.pathname.slice(from.length).replace(/(^|\/)index\.html$/, "").replace(/\/$/, "");
  if (!PAGES.has(path)) return null;
  const parts = path.split("/").filter(Boolean);
  if (path === "help" && url.hash.length > 1) parts.push(url.hash.slice(1));
  return parts;
}
