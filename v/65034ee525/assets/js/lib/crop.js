// Crop math for the engraving area: a circle, or the taller window of the tag with two on it. The crop is stored independent of its size,
// so the same crop re-fits any circle (tag portrait -> keychain disc).
//   cx, cy : point of the image (0..1) placed at the middle of the area
//   zoom   : 1 = the image exactly covers the area (a circle: its short side is the diameter)
//   ratio  : width of the area by its height, 1 for a circle (photoRatio in lib/engraving.js)

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;

/** Where a photo lies to begin with. A face fills the circle; of two in one photo as much is seen as fits. */
export function defaultCrop(ratio = 1) {
  return ratio === 1 ? { cx: 0.5, cy: 0.42, zoom: 1.15 } : { cx: 0.5, cy: 0.45, zoom: 1 };
}

/** The same for one photo. The shop's samples lie as on the finished piece they belong to (`crop`, made for windows of `cropRatio`). */
export function firstCrop(photo, ratio = 1) {
  const wide = ratio === 1 && photo.width > photo.height ? { cx: 0.5, cy: 0.45, zoom: 1.1 } : defaultCrop(ratio);
  return clamp(photo, photo.crop && photo.cropRatio === ratio ? photo.crop : wide, ratio);
}

/** Image placement for an area W wide and H high (any unit). Returns {x, y, w, h} relative to its bounding box. */
export function layout(img, crop, W, H = W) {
  const s = Math.max(W / img.width, H / img.height) * crop.zoom;
  const w = img.width * s;
  const h = img.height * s;
  return { x: W / 2 - crop.cx * w, y: H / 2 - crop.cy * h, w, h };
}

/** The share of the image (per axis) that the area covers. */
function share(img, zoom, ratio) {
  const s = Math.max(ratio / img.width, 1 / img.height) * zoom;
  return [ratio / (img.width * s), 1 / (img.height * s)];
}

/** Keep the area fully covered by the image. */
export function clamp(img, crop, ratio = 1) {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, crop.zoom));
  const [fx, fy] = share(img, zoom, ratio);
  const cx = Math.min(1 - fx / 2, Math.max(fx / 2, crop.cx));
  const cy = Math.min(1 - fy / 2, Math.max(fy / 2, crop.cy));
  return { cx: round(cx), cy: round(cy), zoom: round(zoom) };
}

/** Move by a fraction of the area's width and height (positive dx moves the photo right). */
export function nudge(img, crop, dx, dy, ratio = 1) {
  const [fx, fy] = share(img, crop.zoom, ratio);
  return clamp(img, { ...crop, cx: crop.cx - dx * fx, cy: crop.cy - dy * fy }, ratio);
}

export function setZoom(img, crop, zoom, ratio = 1) {
  return clamp(img, { ...crop, zoom }, ratio);
}

function round(v) {
  return Math.round(v * 10000) / 10000;
}
