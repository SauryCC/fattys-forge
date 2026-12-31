// Outlines of the blanks as SVG paths, made from the engraving templates. Used by the preview and the size drawings.
const ring = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

/** A round disc with a loop on top, drawn in one line, like the finished Relief keychain. The corners between the two are rounded. */
function medal({ circle: c, tab }) {
  const n = (v) => +v.toFixed(1);
  const side = tab.r + 5;
  const y = c.cy - Math.sqrt(c.r ** 2 - side ** 2);
  return `M${c.cx - side} ${n(y)}Q${c.cx - tab.r} ${n(y - 1)} ${c.cx - tab.r} ${n(y - 7)}V${tab.cy}A${tab.r} ${tab.r} 0 0 1 ${c.cx + tab.r} ${tab.cy}V${n(y - 7)}Q${c.cx + tab.r} ${n(y - 1)} ${c.cx + side} ${n(y)}A${c.r} ${c.r} 0 1 1 ${c.cx - side} ${n(y)}Z`;
}

export const outline = (t) => t.path || (t.tab ? medal(t) : ring(t.circle.cx, t.circle.cy, t.circle.r));
export const hole = (t) => ring(t.hole.cx, t.hole.cy, t.hole.r);
