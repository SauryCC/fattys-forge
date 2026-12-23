// The keychain at the top of the home page turns by itself, and follows a finger or the mouse. Everything is complete without this file:
// the opening picture is the first thing painted, and the pictures of the turn are only fetched after the page has loaded.
import { $, $$, prefersReducedMotion } from "../lib/dom.js";

/** Pictures of the keychain turning, about 2.6 degrees apart cut out in the render. */
export const TURN = { count: 32, widths: [480, 840, 1260], w: 1260, h: 1665 };
/** The size for a place this many dots wide. All 32 are loaded, so a step up waits until the smaller one is clearly too soft.
    A phone never gets there: the turn is at most 420 px wide there, 840 dots. */
export const turnWidth = (dots) => TURN.widths[dots > 960 ? 2 : dots > 620 ? 1 : 0];
export const turnFile = (i, width) => `v/1f97df22d6/assets/img/turn/${String(i).padStart(2, "0")}-${width}.webp`;

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const MID = 0.64; // it swings between 0.28, well to the side but still in the light, and 1, nearly straight on; by hand it goes on to the edge
const ROUND = 9000; // milliseconds from one side to the other and back

function bindSpin(scene) {
  const canvas = $("canvas", scene), toggle = $("[data-spin-toggle]", scene);
  const frames = [];
  let shown = -1, at = 1, phase = 0.25, last = 0, near = true, paused = false, held = null, waiting = 0;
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
  const tick = (now) => {
    waiting = 0;
    if (!scene.isConnected || paused || held || !near) { last = 0; return; }
    phase += last ? Math.min(100, now - last) / ROUND : 0;
    last = now;
    at = MID + (1 - MID) * Math.sin(phase * 2 * Math.PI);
    paint();
    run();
  };
  const run = () => { waiting ||= requestAnimationFrame(tick); };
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
      await Promise.all(all.filter((i) => i % 2 === 0).map(fetchOne)); // every second step first: smooth enough to start
      if (!scene.isConnected) return;
      paint();
      scene.classList.add("is-turning");
      toggle.hidden = false;
      run();
      await Promise.all(all.filter((i) => i % 2 === 1).map(fetchOne));
    } catch { /* the still picture stays, or the turn goes on with the pictures that are there */ }
  };
  toggle.addEventListener("click", () => {
    paused = !paused;
    toggle.textContent = paused ? "Play" : "Pause";
    if (!paused) run();
  });
  // dragging sideways turns it; up and down still scrolls the page (touch-action in app.css)
  canvas.addEventListener("pointerdown", (e) => { held = { x: e.clientX, at }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (!held) return;
    at = clamp01(held.at + (e.clientX - held.x) / canvas.clientWidth);
    paint();
  });
  const letGo = () => {
    if (!held) return;
    held = null;
    phase = Math.asin(Math.max(-1, (at - MID) / (1 - MID))) / (2 * Math.PI); // goes on from where it was left
    run();
  };
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);
  new IntersectionObserver((seen) => {
    near = seen.at(-1).isIntersecting;
    if (near) run();
  }).observe(scene);
  const start = () => (window.requestIdleCallback ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300));
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}

export function bindScenes(root) {
  if (prefersReducedMotion() || navigator.connection?.saveData || !("IntersectionObserver" in window)) return;
  $$("[data-spin]", root).forEach(bindSpin);
}
