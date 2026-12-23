// In-memory photo store for this tab only. Nothing is uploaded or persisted.
// Each photo tracks its owners (a draft or bag lines). When no owner is left, the object URL
// is revoked and the bytes are dropped, so deleting one line never breaks another line that
// shares the photo (for example a matching keychain).

const photos = new Map();
let seq = 0;
let urlApi = {
  create: (blob) => URL.createObjectURL(blob),
  revoke: (url) => URL.revokeObjectURL(url),
};

export function _setUrlApi(api) {
  urlApi = api;
}

export function addPhoto({ blob, width, height, type, source = "upload", ...meta }) {
  const id = `ph_${Date.now().toString(36)}_${(++seq).toString(36)}`;
  photos.set(id, { ...meta, id, blob, url: urlApi.create(blob), width, height, type, source, owners: new Set(), made: [] });
  return id;
}

/** What the previews engrave: the drawing made from the photo where there is one (the sample), otherwise the photo itself. Both have the same frame. */
export const engravedFrom = (photo) => photo.art || photo.url;

/** Register a static sample image (no blob, never revoked). */
export function addStaticPhoto({ url, width, height, source = "sample", key, ...meta }) {
  const id = key || `ph_static_${(++seq).toString(36)}`;
  if (!photos.has(id)) photos.set(id, { ...meta, id, url, width, height, type: "image/jpeg", source, owners: new Set(), made: [], static: true });
  return id;
}

export function getPhoto(id) {
  return id ? photos.get(id) || null : null;
}

/** Keep a picture that was made from a photo (its relief): it goes when the photo goes. Beyond `most`, the oldest one nobody is looking at makes room. */
export function keepWith(id, blob, meta, { most, inUse }) {
  const p = photos.get(id);
  if (!p) return null;
  const made = { ...meta, url: urlApi.create(blob) };
  p.made.push(made);
  while (p.made.length > most) {
    const old = p.made.findIndex((m) => m !== made && !inUse(m.url));
    if (old < 0) break;
    urlApi.revoke(p.made.splice(old, 1)[0].url);
  }
  return made;
}

export function retain(id, owner) {
  const p = photos.get(id);
  if (p) p.owners.add(owner);
}

export function release(id, owner) {
  const p = photos.get(id);
  if (!p) return;
  p.owners.delete(owner);
  if (p.owners.size === 0 && !p.static) {
    for (const { url } of [p, ...p.made]) urlApi.revoke(url);
    photos.delete(id);
  }
}

export function transfer(id, fromOwner, toOwner) {
  retain(id, toOwner);
  release(id, fromOwner);
}

export function stats() {
  let uploads = 0;
  for (const p of photos.values()) if (!p.static) uploads++;
  return { total: photos.size, uploads };
}
