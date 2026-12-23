// A photo as deep relief: numbers in, numbers out. relief.js decides what is engraved and keeps the pictures; engrave-worker.js runs this beside the page.

/** Depth and softness in units of the drawing, the light in degrees. The stand-in filter in views/preview.js takes the same numbers. */
export const RELIEF = { depth: 5, soft: 0.9, azimuth: 235, elevation: 50, light: 1.3, shaded: 0.85, base: 0.2 };

/**
 * Turns the pixels of a photo (RGBA, changed in place) into a relief lit from the upper left: lights and darks become heights.
 * One unit of the drawing is `unit` pixels, so the depth belongs to the piece and not to the size of the picture.
 * `tone`: red, green and blue of the metal, each from the deepest to the highest spot (0 to 1).
 */
export function engrave(px, w, h, unit, tone) {
  const n = w * h, grey = new Uint8Array(n), height = new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) grey[i] = (height[i] = 0.2126 * px[j] + 0.7152 * px[j + 1] + 0.0722 * px[j + 2]) + 0.5;
  soften(height, w, h, RELIEF.soft * unit);
  const [red, green, blue] = tone.map(scale);
  const a = (RELIEF.azimuth * Math.PI) / 180, e = (RELIEF.elevation * Math.PI) / 180, { light, shaded, base } = RELIEF;
  const lx = Math.cos(a) * Math.cos(e), ly = Math.sin(a) * Math.cos(e), lz = Math.sin(e);
  const steep = (RELIEF.depth * unit) / 255;
  for (let y = 0, i = 0, j = 0; y < h; y++) {
    const up = y > 0 ? w : 0, down = y < h - 1 ? w : 0, last = i + w - 1;
    let before = height[i], here = before;
    for (; i <= last; i++, j += 4) {
      const after = i < last ? height[i + 1] : here;
      const nx = steep * (before - after), ny = steep * (height[i - up] - height[i + down]);
      before = here;
      here = after;
      let k = (light * (nx * lx + ny * ly + lz)) / Math.sqrt(nx * nx + ny * ny + 1);
      k = base + shaded * (k < 0 ? 0 : k > 1 ? 1 : k);
      const v = grey[i];
      px[j] = k * red[v];
      px[j + 1] = k * green[v];
      px[j + 2] = k * blue[v];
      px[j + 3] = 255;
    }
  }
}

/** Tones from the deepest to the highest spot, as 256 steps. */
function scale(tones) {
  return Float32Array.from({ length: 256 }, (_, v) => {
    const at = (v / 255) * (tones.length - 1), k = Math.min(tones.length - 2, Math.floor(at));
    return 255 * (tones[k] + (at - k) * (tones[k + 1] - tones[k]));
  });
}

/** A Gaussian blur made of three running averages, in place. Beyond the edge the picture goes on as it ends. */
function soften(a, w, h, sigma) {
  const ideal = Math.sqrt(4 * sigma * sigma + 1), small = 2 * Math.floor((ideal - 1) / 2) + 1;
  const times = Math.round((12 * sigma * sigma - 3 * small * small - 12 * small - 9) / (-4 * small - 4));
  const sizes = [0, 1, 2].map((pass) => (pass < times ? small : small + 2)).filter((size) => size > 1);
  const pad = small + 2, row = new Float32Array(w + 2 * pad), out = new Float32Array(w + 2 * pad), sum = new Float32Array(w);
  // along the rows: all averages of one row at once
  for (let y = 0; y < h; y++) {
    let from = row, to = out;
    row.set(a.subarray(y * w, y * w + w), pad);
    for (const size of sizes) {
      const r = (size - 1) / 2, k = 1 / size;
      from.fill(from[pad], 0, pad);
      from.fill(from[pad + w - 1], pad + w);
      let s = 0;
      for (let x = pad - r; x <= pad + r; x++) s += from[x];
      for (let x = pad, end = pad + w; x < end; x++) {
        to[x] = s * k;
        s += from[x + r + 1] - from[x - r];
      }
      [from, to] = [to, from];
    }
    a.set(from.subarray(pad, pad + w), y * w);
  }
  // down the columns: whole rows are added and taken away
  let from = a, to = new Float32Array(a.length);
  for (const size of sizes) {
    const r = (size - 1) / 2, k = 1 / size, at = (y) => Math.min(h - 1, Math.max(0, y)) * w;
    sum.fill(0);
    for (let y = -r; y <= r; y++) for (let x = 0, i = at(y); x < w; x++, i++) sum[x] += from[i];
    for (let y = 0; y < h; y++) {
      for (let x = 0, i = y * w, next = at(y + r + 1), gone = at(y - r); x < w; x++, i++, next++, gone++) {
        const s = sum[x];
        to[i] = s * k;
        sum[x] = s + from[next] - from[gone];
      }
    }
    [from, to] = [to, from];
  }
  if (from !== a) a.set(from);
}
