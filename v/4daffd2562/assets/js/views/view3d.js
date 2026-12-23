// The keychain in 3D, to turn by hand: one place in the gallery (views/product.js, gallerySlide). The library (three.js, 620 KB, 160 KB
// zipped) and the model (1.7 MB) are only fetched when a visitor opens the view, from the shop's own address. The picture stands there
// until the first frame is drawn, and stays when there is no WebGL or something doesn't load.
import { $, prefersReducedMotion } from "../lib/dom.js";

const MODELS = { keychain: "v/1f97df22d6/assets/img/model/relief-keychain.glb" };

/** How far it turns to each side, in degrees. Thickness, depth and the back are guesses until the real piece is filmed, so the back never shows. */
export const LIMIT = 50;
const START = 15; // about as the picture before it
export const said = (angle) => (Math.abs(angle) < 1 ? "Facing you" : `Turned ${Math.abs(Math.round(angle))} degrees to the ${angle < 0 ? "left" : "right"}`);

// One canvas for the whole visit. Browsers allow a few drawing contexts per page and count closed ones for a while (Safari until it
// tidies up its memory), so a new one for every opening would run out. What takes memory is made for each opening and given back.
let kept = null; // { canvas, gl, renderer }

/** Starts the view in `box` and returns the function that ends it and gives the graphics memory back. */
export function open3d(box) {
  const place = $("canvas", box), range = $("input", box), note = $("[role=status]", box);
  const stop = new AbortController(); // ends the download and every listener
  const still = prefersReducedMotion();
  let canvas = place, world = null, now = START, to = START, frame = 0, closed = false;

  const state = (name, text) => { box.dataset.state = name; note.textContent = text; };

  const draw = () => {
    frame = 0;
    if (closed || !world?.piece) return;
    now = still || Math.abs(to - now) < 0.1 ? to : now + (to - now) * 0.16;
    world.piece.rotation.y = (now * Math.PI) / 180;
    world.scene.environmentIntensity = 0.72 + 0.85 * Math.min(1, Math.abs(now) / 30); // metal turned away mirrors a darker part of the room: keep it warm
    kept.renderer.render(world.scene, world.camera);
    canvas.dataset.angle = now.toFixed(1);
    if (now !== to) ask();
  };
  const ask = () => { frame ||= requestAnimationFrame(draw); };
  const turn = (angle) => {
    to = Math.min(LIMIT, Math.max(-LIMIT, angle));
    range.value = Math.round(to);
    range.setAttribute("aria-valuetext", said(to));
    ask();
  };
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (closed || !w || !h) return;
    kept.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    kept.renderer.setSize(w, h, false);
    world.camera.aspect = w / h;
    world.camera.updateProjectionMatrix();
    draw(); // a canvas is empty after its size has changed
  };

  function close() {
    if (closed) return;
    closed = true;
    stop.abort();
    cancelAnimationFrame(frame);
    world?.watch?.disconnect();
    if (world?.piece) empty(world.piece);
    world?.light.dispose();
    world = null;
    if (kept?.renderer) {
      kept.renderer.renderLists.dispose();
      kept.renderer.setPixelRatio(1);
      kept.renderer.setSize(1, 1, false);
    }
    if (canvas !== place) {
      delete canvas.dataset.angle;
      canvas.replaceWith(place);
    }
    state("", "");
  }

  const fail = () => {
    close();
    kept?.gl.getExtension("WEBGL_lose_context")?.loseContext();
    kept = null; // the next try starts from nothing
    state("off", "The 3D view can’t be shown here. This is a picture of the same piece.");
  };

  async function start() {
    if (!kept) {
      const fresh = document.createElement("canvas");
      const gl = fresh.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
      if (!gl) return fail(); // asked before anything is downloaded
      kept = { canvas: fresh, gl };
    }
    canvas = kept.canvas;
    for (const { name, value } of place.attributes) canvas.setAttribute(name, value);
    place.replaceWith(canvas);
    listen();
    try {
      const [three, model] = await Promise.all([
        import("../vendor/three.js"),
        fetch(MODELS[canvas.dataset.view], { signal: stop.signal }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`model: ${r.status}`)))),
      ]);
      const { scene: piece } = await new three.GLTFLoader().parseAsync(model, "");
      if (closed) return empty(piece);
      const { renderer } = (kept = { ...kept, renderer: kept.renderer || new three.WebGLRenderer({ canvas, context: kept.gl, alpha: true, antialias: true }) });
      renderer.toneMapping = three.NeutralToneMapping;
      const scene = new three.Scene(), maker = new three.PMREMGenerator(renderer), room = new three.RoomEnvironment();
      world = { scene, piece, light: maker.fromScene(room, 0.03) };
      room.traverse((o) => o.isInstancedMesh && o.dispose()); // room.dispose() leaves these out
      room.dispose();
      maker.dispose();
      scene.environment = world.light.texture;
      const lamp = new three.DirectionalLight(0xffffff, 1.6); // from the upper left, low over the metal, so that the engraving throws light and shade
      lamp.position.set(-0.6, 0.8, 0.55);
      scene.add(piece, lamp);
      // Metres. The disc is 35 mm across around the middle, the key ring runs out of the top of the frame as in the picture.
      world.camera = new three.PerspectiveCamera(20, 1, 0.01, 1);
      world.camera.position.set(0, 0.0036, 0.155);
      fit();
      state("on", "");
      world.watch = new ResizeObserver(fit);
      world.watch.observe(canvas);
    } catch {
      if (!closed) fail();
    }
  }

  function listen() {
    const on = (el, type, heard) => el.addEventListener(type, heard, { signal: stop.signal });
    let from = null;
    const pull = (e) => { if (from) turn(from.angle + ((e.clientX - from.x) / canvas.clientWidth) * 150); };
    on(canvas, "pointerdown", (e) => {
      if (!world || !e.isPrimary || e.button) return;
      from = { x: e.clientX, angle: to };
      canvas.setPointerCapture(e.pointerId);
    });
    on(canvas, "pointermove", pull);
    on(canvas, "pointerup", (e) => { pull(e); from = null; });
    on(canvas, "pointercancel", () => (from = null)); // a finger that scrolls the page instead
    on(range, "input", () => turn(Number(range.value)));
    on(canvas, "webglcontextlost", (e) => { e.preventDefault(); fail(); });
    on(window, "shop:shown", () => { if (!box.isConnected) close(); }); // another page
  }

  state("loading", "Loading the 3D view…");
  range.value = START;
  range.setAttribute("aria-valuetext", said(START));
  start();
  return close;
}

/** Gives back what a model holds: shapes, materials and the pictures on them. */
function empty(piece) {
  piece.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material ?? []].flat()) {
      for (const t of Object.values(m)) if (t?.isTexture) { t.dispose(); t.source.data?.close?.(); }
      m.dispose();
    }
  });
}
