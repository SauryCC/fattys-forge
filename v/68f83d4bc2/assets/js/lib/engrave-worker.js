// Works out the relief beside the page (see relief.js): a slow phone needs a third of a second for it, and the page has to answer meanwhile.
import { engrave } from "./engrave.js";

addEventListener("message", ({ data: { id, px, w, h, unit, tone } }) => {
  engrave(px, w, h, unit, tone);
  postMessage({ id, px }, [px.buffer]);
});
