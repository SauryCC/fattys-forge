// The keychain at the top of the home page turns by itself, and follows a finger or the mouse. Everything is complete without this file:
// the opening picture is the first thing painted, and the pictures of the turn are only fetched after the page has loaded.
import { $, $$, prefersReducedMotion } from "../lib/dom.js";
import { STORE } from "../config/store.js";

/** Pictures of the keychain turning, about 2.6 degrees apart cut out in the render. */
export const TURN = { count: 32, widths: [480, 840, 1260], w: 1260, h: 1665 };
/** The size for a place this many dots wide. All 32 are loaded, so a step up waits until the smaller one is clearly too soft.
    A phone never gets there: the turn is at most 420 px wide there, 840 dots. */
export const turnWidth = (dots) => TURN.widths[dots > 960 ? 2 : dots > 620 ? 1 : 0];
export const turnFile = (i, width) => `v/f1837ae19c/assets/img/turn/${String(i).padStart(2, "0")}-${width}.webp`;

/** The three things the shop makes, side by side on the home page and in the film: where each is worn, its name, and the engraving style its price is for.
    `who`: the tag shows the owner with their pet (config/store.js, WHO). `note`: what is in the picture but doesn't come with the piece; it stands on the page, the film
    goes without (owner, 2026-12-25). Every price stands under its own piece and nobody adds them up: $50 is for one of them (owner, 2026-12-23). */
export const TRIO = [
  { handle: "portrait-keychain", tier: "relief", name: "Keychain", worn: "On your keys." },
  { handle: "portrait-id-tag", tier: "relief", name: "Pet tag", worn: "On your pet’s collar.", who: "duo", note: "Collar not included" },
  { handle: "portrait-necklace", tier: "relief", name: "Necklace", worn: "Around your neck." },
];

/** The promo film (tools/film_web.py): a wide one, and a tall one for phones held upright. `says` is every sentence it shows, one after the other: the film
    takes them from here, and the page reads them out to people who can't see it. Whoever sees it for the first time has to understand it (owner, 2026-12-23).
    Before the last sentence it shows the three pieces with their prices (TRIO). */
export const FILM = {
  seconds: 15,
  says: ["Your pet’s photo, engraved in metal.", "Send us a photo.", "We engrave it.", ...TRIO.map((x) => x.worn), "We make only one from each photo."],
  free: "Free US shipping",
  wideFrom: "(min-width: 768px)", files: ["film-wide.mp4", "film-tall.mp4", "cover-wide-800.webp", "cover-wide-1600.webp", "cover-tall-720.webp"],
};
/** Every word of the film in its order. `price(piece)` writes out what a piece costs: "$50". */
export const filmWords = (price) => [
  ...FILM.says.slice(0, -1),
  ...TRIO.flatMap((x) => [`${x.name} ${price(x)}.`, ...(STORE.shipping.freeTiers.includes(x.tier) ? [`${FILM.free}.`] : [])]),
  FILM.says.at(-1),
];
export const filmFile = (name) => `v/f1837ae19c/assets/img/film/${name}`;

/** Nothing to see, in the shape of the film. Without a poster Chrome lays dark gray over the cover until the film has loaded.
    With one of another shape Safari's engine plays the film in that shape, small and between black bars. */
export const clearPoster = (w, h) => `data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27${w}%27 height=%27${h}%27/%3E`;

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

/** The film plays without sound while it is on the screen. Sound only comes when the visitor asks for it. Nothing of it is loaded before. */
function bindFilm(scene, root, calm) {
  const video = $("video", scene), sound = $("[data-film-sound]", scene);
  if (!matchMedia(FILM.wideFrom).matches) video.poster = clearPoster(9, 16);
  let byUs = false, stopped = false; // stopped: the visitor pressed pause, so it doesn't start again by itself
  const withSound = () => {
    video.muted = false;
    video.currentTime = 0;
    video.play().catch(() => { /* the film's own controls are there */ });
  };
  // The cover lies under the film until that has a picture. Then it goes: on a phone a hair of it showed along the upper edge.
  // Safari's engine may have loaded it before this script is here, in spite of preload="none": then nothing more is announced.
  const uncover = () => $(".film-frame", scene).classList.add("has-film");
  if (video.readyState >= 2) uncover();
  else video.addEventListener("loadeddata", uncover, { once: true });
  sound.hidden = false;
  sound.addEventListener("click", withSound);
  $$("[data-watch]", root).forEach((link) => link.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    withSound(); // first, while the browser still counts it as an answer to the click
    const there = () => scene.scrollIntoView({ block: "center", behavior: "instant" });
    there();
    requestAnimationFrame(() => requestAnimationFrame(there)); // the sections in between are only laid out on approach
    video.focus({ preventScroll: true });
  }));
  if (calm || !("IntersectionObserver" in window)) return;
  video.addEventListener("pause", () => { if (!byUs && !video.ended) stopped = true; byUs = false; });
  video.addEventListener("play", () => { stopped = false; });
  const frame = $(".film-frame", scene);
  const startMuted = () => {
    if (!video.currentTime) video.muted = true;
    video.play().catch(() => { /* not allowed to start by itself: the cover and the controls stay */ });
  };
  let autoplay;
  new IntersectionObserver((seen) => {
    clearTimeout(autoplay);
    const part = seen.at(-1).intersectionRatio;
    if (part >= 0.5 && video.paused && !video.ended && !stopped) {
      // Scrolling straight through the film should not start a decoder just as
      // the visitor grabs the comparison slider. An explicit play stays immediate.
      if (!matchMedia(FILM.wideFrom).matches) return startMuted();
      autoplay = setTimeout(() => {
        if (!scene.isConnected || document.hidden || stopped || !video.paused || video.ended) return;
        const r = frame.getBoundingClientRect();
        if (Math.min(r.bottom,innerHeight)-Math.max(r.top,0) >= r.height/2) startMuted();
      },200);
    } else if (part === 0 && !video.paused) {
      byUs = true;
      video.pause();
    }
  }, { threshold: [0, 0.5] }).observe(frame);
}

export function bindScenes(root) {
  const calm = prefersReducedMotion() || !!navigator.connection?.saveData;
  $$("[data-film]", root).forEach((scene) => bindFilm(scene, root, calm));
  if (calm || !("IntersectionObserver" in window)) return;
  $$("[data-spin]", root).forEach(bindSpin);
}
