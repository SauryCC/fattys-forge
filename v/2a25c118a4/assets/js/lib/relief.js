// The customer's photo as deep relief: worked out once per crop and kept as a picture.
// The light filter of SVG gives the same look and stands in until the picture is ready. It cannot do the whole job, because Safari works
// that light out per pixel of the screen: the same piece came out flat on an iPhone and nearly black in a small picture of the bag.
// Here depth is measured on the piece, so it is the same in every browser, on every screen and at every size.
import { layout } from "./crop.js";
import { engrave } from "./engrave.js";
import { getPhoto, keepWith, engravedFrom } from "./photo-store.js";
import { esc } from "./format.js";

const LONGEST = 830; // pixels: as fine as a phone or a desktop shows the large preview
const FINEST = 4.5; // pixels per unit of the drawing, for the small circles of the tag and the necklace
const MARGIN = 0.1; // the picture reaches this much of the diameter beyond the circle: enough for two presses on an arrow
const KEEP = 12; // pictures per photo

const jobs = new Map();
let timer = 0;
let line = Promise.resolve();

/**
 * What to draw inside a portrait circle of diameter D, whose box starts at 0,0: the finished relief of this crop. Until that is ready,
 * the last finished picture moves along; where it does not fill the circle, the photo behind the light filter (slow in Safari) lies under it.
 */
export function reliefImages(photo, crop, D, tone, filter) {
  const key = [photo.id, D, crop.cx, crop.cy, crop.zoom].join("_");
  const made = photo.made.filter((m) => m.D === D), last = made[made.length - 1];
  const exact = made.find((m) => m.key === key);
  if (!exact) order(key, { id: photo.id, crop, D, tone });
  const L = layout(photo, crop, D), show = exact || last;
  const [x, y, w, h] = show ? show.part : [0, 0, 0, 0];
  const fills = exact || (L.x + x * L.w <= 0 && L.y + y * L.h <= 0 && L.x + (x + w) * L.w >= D && L.y + (y + h) * L.h >= D);
  return `<g data-relief="${esc(key)}">${fills ? "" : photoImage(engravedFrom(photo), L, `filter="${filter}"`)}${show ? photoImage(show.url, L, exact ? "data-exact" : "", show.part) : ""}</g>`;
}

/** An image laid out as L; `part` when it shows only a part of the photo: left, top, width and height as shares of it. */
export function photoImage(url, L, more = "", [x, y, w, h] = [0, 0, 1, 1]) {
  const n = (v) => v.toFixed(2);
  return `<image href="${esc(url)}" x="${n(L.x + x * L.w)}" y="${n(L.y + y * L.h)}" width="${n(w * L.w)}" height="${n(h * L.h)}" preserveAspectRatio="none" ${more}/>`;
}

/** Wait for a pause: a slider asks for a new crop many times a second. */
function order(key, job) {
  if (typeof document === "undefined") return;
  jobs.set(key, job);
  clearTimeout(timer);
  timer = setTimeout(() => (line = line.then(work, work)), 60);
}

async function work() {
  for (const [key, job] of [...jobs]) {
    jobs.delete(key);
    const places = () => [...document.querySelectorAll("[data-relief]")].filter((g) => g.dataset.relief === key);
    const photo = getPhoto(job.id);
    if (!photo || !places().length) continue; // the customer is already somewhere else
    try {
      const made = photo.made.find((m) => m.key === key) || (await make(photo, key, job));
      if (made) places().forEach((g) => (g.innerHTML = photoImage(made.url, layout(photo, job.crop, job.D), "data-exact", made.part)));
    } catch {
      // The filter stays: the preview is complete with it.
    }
  }
}

/* The calculation runs beside the page. Where that is not possible (browsers from before 2023), the page does it itself. */
let helper = null;
let alone = false;
let count = 0;
const waiting = new Map();

/** `read` gets the pixels of the photo. They are handed over to the helper, not copied, so the page reads them again if the helper fails. */
function engraved(read, w, h, unit, tone) {
  const here = () => {
    const px = read();
    engrave(px, w, h, unit, tone);
    return px;
  };
  if (!helper && !alone) startHelper();
  if (alone) return here();
  return new Promise((done) => {
    const px = read();
    waiting.set(++count, { done, here });
    helper.postMessage({ id: count, px, w, h, unit, tone }, [px.buffer]);
  });
}

function startHelper() {
  const giveUp = () => {
    alone = true;
    for (const { done, here } of waiting.values()) done(here());
    waiting.clear();
  };
  try {
    helper = new Worker(new URL("./engrave-worker.js", import.meta.url), { type: "module" });
  } catch {
    return giveUp();
  }
  helper.onerror = (e) => {
    e.preventDefault();
    giveUp();
  };
  helper.onmessage = ({ data: { id, px } }) => {
    waiting.get(id)?.done(px);
    waiting.delete(id);
  };
}

const opened = new WeakMap();
async function open(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

async function make(photo, key, { crop, D, tone }) {
  if (!opened.has(photo)) opened.set(photo, open(engravedFrom(photo)));
  const img = await opened.get(photo);
  const L = layout(photo, crop, D), over = D * MARGIN;
  const left = Math.max(L.x, -over), top = Math.max(L.y, -over);
  const wide = Math.min(L.x + L.w, D + over) - left, high = Math.min(L.y + L.h, D + over) - top;
  const unit = Math.min(FINEST, LONGEST / (D + 2 * over));
  const part = [(left - L.x) / L.w, (top - L.y) / L.h, wide / L.w, high / L.h];
  const canvas = document.createElement("canvas");
  const w = (canvas.width = Math.round(wide * unit)), h = (canvas.height = Math.round(high * unit));
  const g = canvas.getContext("2d"); // read only once, so the graphics card may draw it: four times faster than asking for willReadFrequently
  g.imageSmoothingQuality = "high";
  g.drawImage(img, part[0] * img.naturalWidth, part[1] * img.naturalHeight, part[2] * img.naturalWidth, part[3] * img.naturalHeight, 0, 0, w, h);
  const px = await engraved(() => g.getImageData(0, 0, w, h).data, w, h, unit, tone);
  g.putImageData(new ImageData(px, w, h), 0, 0);
  const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.92));
  const made = blob && keepWith(photo.id, blob, { key, D, part }, { most: KEEP, inUse: (url) => !!document.querySelector(`image[href="${url}"]`) });
  if (made) await open(made.url); // in memory before it is shown, so the piece is never blank
  return made;
}
