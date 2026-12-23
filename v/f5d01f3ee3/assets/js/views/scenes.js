// The two moving moments of the home page. Both follow the scroll bar and never hold it: the page scrolls as always, the picture only answers.
// Everything is complete without this file. The turn stands still as one picture, the close-up shows one light, no text waits for a script.
import { $, $$, prefersReducedMotion } from "../lib/dom.js";

/** Pictures of the keychain turning, about 2.6 degrees apart cut out in the render. */
export const TURN = { count: 32, widths: [480, 840, 1260], w: 1260, h: 1665 };
/** The size for a place this many dots wide. All 32 are loaded, so a step up waits until the smaller one is clearly too soft.
    A phone never gets there: the turn is at most 420 px wide there, 840 dots. */
export const turnWidth = (dots) => TURN.widths[dots > 960 ? 2 : dots > 620 ? 1 : 0];
export const turnFile = (i, width) => `v/2e9155e818/assets/img/turn/${String(i).padStart(2, "0")}-${width}.webp`;

const clamp01 = (n) => Math.min(1, Math.max(0, n));

/** Calls draw(0…1) while the element is near the screen, a little behind the scroll bar so that a mouse wheel does not make it jerk. */
function follow(el, measure, draw) {
  let now = null, waiting = 0;
  const tick = () => {
    waiting = 0;
    if (!el.isConnected) return window.removeEventListener("scroll", ask);
    const r = el.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) { now = null; return; }
    const to = clamp01(measure(r));
    now = now === null || Math.abs(to - now) < 0.001 ? to : now + (to - now) * 0.2;
    draw(now);
    if (now !== to) ask();
  };
  const ask = () => { waiting ||= requestAnimationFrame(tick); };
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", ask, { passive: true });
  ask();
  return ask;
}

function bindTurn(scene) {
  const canvas = $("canvas", scene);
  const facts = $$("[data-fact]", scene);
  const frames = [];
  let shown = -1, at = 0;
  const paint = () => {
    // the nearest picture that has arrived
    const want = Math.round(at * (TURN.count - 1));
    let best = -1;
    frames.forEach((f, i) => { if (f && (best < 0 || Math.abs(i - want) < Math.abs(best - want))) best = i; });
    if (best < 0 || best === shown) return;
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(frames[best], 0, 0, canvas.width, canvas.height);
    shown = best;
  };
  const load = async () => {
    const width = turnWidth(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    canvas.width = width;
    canvas.height = Math.round((width * TURN.h) / TURN.w);
    const fetchOne = async (i) => {
      const img = new Image();
      img.src = turnFile(i, width);
      await img.decode();
      frames[i] = img;
    };
    const all = [...Array(TURN.count).keys()];
    try {
      await Promise.all(all.filter((i) => i % 4 === 0).map(fetchOne)); // a coarse turn first, then the steps in between
      paint();
      scene.classList.add("is-turning");
      for (const rest of [all.filter((i) => i % 4 === 2), all.filter((i) => i % 2 === 1)]) {
        await Promise.all(rest.map(fetchOne));
        shown = -1;
        paint();
      }
    } catch { /* the still picture stays, or the turn goes on with the pictures that are there */ }
  };
  new IntersectionObserver((seen, watch) => {
    if (!seen.some((s) => s.isIntersecting)) return;
    watch.disconnect();
    load();
  }, { rootMargin: "100% 0px" }).observe(scene);
  follow(scene, (r) => -r.top / Math.max(1, r.height - innerHeight), (p) => {
    at = p;
    paint();
    const on = Math.min(facts.length - 1, Math.floor(p * facts.length));
    facts.forEach((f, i) => f.classList.toggle("is-quiet", i !== on));
  });
}

function bindLight(box) {
  const [, second, third] = $$("img", box);
  follow(box, (r) => (innerHeight - r.top) / (innerHeight + r.height), (p) => {
    const t = clamp01((p - 0.22) / 0.56) * 2;
    second.style.opacity = clamp01(t).toFixed(3);
    third.style.opacity = clamp01(t - 1).toFixed(3);
  });
}

export function bindScenes(root) {
  if (prefersReducedMotion() || navigator.connection?.saveData || !("IntersectionObserver" in window)) return;
  $$("[data-turn]", root).forEach(bindTurn);
  $$("[data-light]", root).forEach(bindLight);
}
