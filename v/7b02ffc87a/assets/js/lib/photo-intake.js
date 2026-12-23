// Photo checks before anything is shown: file size, real file type (magic bytes), decodability,
// pixel size and orientation. The photo is re-encoded in the browser, which applies the camera's
// rotation and drops metadata such as GPS location. Nothing is uploaded.
import { STORE } from "../config/store.js";
import { bytes } from "./format.js";

const MAX_LONG_SIDE = 2400;
const MAX_PIXELS = 60e6;

export class PhotoError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export async function sniff(file) {
  const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const ascii = (a, b) => String.fromCharCode(...head.slice(a, b));
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
  if (head[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && /^(heic|heix|hevc|hevx|mif1|msf1|heim|heis)$/.test(ascii(8, 12))) return "image/heic";
  if (ascii(4, 8) === "ftyp" && /^(avif|avis)$/.test(ascii(8, 12))) return "image/avif";
  if (ascii(0, 3) === "GIF") return "image/gif";
  return "unknown";
}

export const HEIC_HELP =
  "This looks like an HEIC photo, which this browser can’t open. On iPhone, choose the photo from your Photos library in Safari, which usually converts it to JPEG. On a Mac, open it in Preview and choose File › Export › JPEG, then add that copy.";

/** The photo, turned upright. Browsers from before 2023 (iOS 15, Chrome 111) refuse this option, and a HEIC photo may only open as an ordinary picture: both go through an <img>, which turns it as well. A damaged file stays an error. */
async function open(file, type) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch (err) {
    if (!(err instanceof TypeError) && type !== "image/heic") throw err;
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The same file always gives the same value, so the bag can tell that a photo is used twice. It stays in this tab, like the photo. */
async function fingerprint(file) {
  if (!globalThis.crypto?.subtle) return null; // only on pages without https
  const sum = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function intake(file) {
  const cfg = STORE.photo;
  if (!file) throw new PhotoError("none", "No photo was selected.");
  if (file.size > cfg.maxBytes) {
    throw new PhotoError("too_large", `This photo is ${bytes(file.size)}. Choose one under ${bytes(cfg.maxBytes)}, or save a smaller copy and add that.`);
  }
  if (file.size === 0) throw new PhotoError("empty", "This file is empty. Choose the photo again or try another copy.");
  const type = await sniff(file);
  if (!cfg.acceptedTypes.includes(type) && type !== "image/heic") {
    const what = type === "unknown" ? "This file isn’t a photo we can use." : `${type.replace("image/", "").toUpperCase()} files aren’t supported yet.`;
    throw new PhotoError("type", `${what} Choose a ${cfg.acceptedLabel} photo.`);
  }
  let bitmap;
  try {
    bitmap = await open(file, type);
  } catch {
    if (type === "image/heic") throw new PhotoError("heic", HEIC_HELP);
    throw new PhotoError("decode", "This photo couldn’t be opened. It may be damaged or only partly downloaded. Try another copy of the photo.");
  }
  if (bitmap.width * bitmap.height > MAX_PIXELS) {
    bitmap.close?.();
    throw new PhotoError("pixels", "This image is too large to work with here. Save a copy under 60 megapixels and add that.");
  }
  const scale = Math.min(1, MAX_LONG_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);
  const original = { width: bitmap.width, height: bitmap.height };
  bitmap.close?.();
  const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.92));
  if (!blob) throw new PhotoError("decode", "This photo couldn’t be prepared. Try another copy of the photo.");
  const orientation = original.width > original.height ? "landscape" : original.width < original.height ? "portrait" : "square";
  const warnings = sizeWarnings(original.width, original.height);
  return { blob, fingerprint: await fingerprint(file), width: w, height: h, original, orientation, type, warnings, convertedFrom: type === "image/heic" ? "HEIC" : null };
}

export function sizeWarnings(w, h) {
  return Math.min(w, h) < STORE.photo.minShortSide
    ? [`This photo is small (${w} × ${h} px). Fine detail may not show. Use the original photo if you have it.`]
    : [];
}

export function describePhoto(p) {
  const o = p.width > p.height ? "landscape" : p.width < p.height ? "portrait" : "square";
  return `${p.originalWidth || p.width} × ${p.originalHeight || p.height} px, ${o}`;
}
