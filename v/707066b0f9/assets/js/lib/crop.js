// Crop math for a circular engraving area. The crop is stored independent of circle size,
// so the same crop re-fits any circle (tag portrait -> keychain disc).
//   cx, cy : point of the image (0..1) placed at the circle's center
//   zoom   : 1 = the image's short side exactly covers the circle diameter

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;

export function defaultCrop() {
  return { cx: 0.5, cy: 0.42, zoom: 1.15 };
}

/** Image placement for a circle of diameter D (any unit). Returns {x, y, w, h} relative to the circle's bounding box. */
export function layout(img, crop, D) {
  const s = (D / Math.min(img.width, img.height)) * crop.zoom;
  const w = img.width * s;
  const h = img.height * s;
  return { x: D / 2 - crop.cx * w, y: D / 2 - crop.cy * h, w, h };
}

/** Keep the circle fully covered by the image. */
export function clamp(img, crop) {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, crop.zoom));
  const short = Math.min(img.width, img.height);
  // fraction of the image (per axis) that the circle diameter covers
  const fx = short / (img.width * zoom);
  const fy = short / (img.height * zoom);
  const cx = Math.min(1 - fx / 2, Math.max(fx / 2, crop.cx));
  const cy = Math.min(1 - fy / 2, Math.max(fy / 2, crop.cy));
  return { cx: round(cx), cy: round(cy), zoom: round(zoom) };
}

/** Move by a fraction of the circle diameter (positive dx moves the photo right). */
export function nudge(img, crop, dx, dy) {
  const short = Math.min(img.width, img.height);
  const fx = short / (img.width * crop.zoom);
  const fy = short / (img.height * crop.zoom);
  return clamp(img, { ...crop, cx: crop.cx - dx * fx, cy: crop.cy - dy * fy });
}

export function setZoom(img, crop, zoom) {
  return clamp(img, { ...crop, zoom });
}

function round(v) {
  return Math.round(v * 10000) / 10000;
}
