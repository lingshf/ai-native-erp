// Geometry of the "is it on screen" rule shared by every ✦ scene (D1022 ⑤); no browser needed, so the rejection can be rehearsed.

/** Gap kept between a revealed element's bottom edge and the viewport bottom, so the content above it shows with it. */
export const REVEAL_MARGIN = 120;

/** Layout rounds a scrolled cell to a fraction of a pixel (a card scrolled to its end leaves 0.16 px of the last cell past the frame); that is not a cut. */
const SUBPIXEL = 0.5;

/**
 * True when a table is not fully in view vertically, whether it is taller than the viewport or only starts too low or too high (v0.51.0 gate 2: an 808 px
 * table at y 168 in a 900 px viewport). Such a table is scrolled so its top meets the viewport top, and only its header row and first body row are asserted.
 */
export function tableNeedsTopView(box, viewport) {
  return box !== null && box !== undefined && (box.y < -SUBPIXEL || box.y + box.height > viewport.height + SUBPIXEL);
}

/**
 * Returns why `box` is not fully inside `viewport` (and inside `frame`, a scroll container's box, when given), or null.
 * `box` and `frame` are Playwright bounding boxes; null means the element has no box, undefined `frame` means no container check.
 */
export function placementProblem(what, box, viewport, frame) {
  const inside = (outer) => box.x >= outer.x - SUBPIXEL && box.y >= outer.y - SUBPIXEL && box.x + box.width <= outer.x + outer.width + SUBPIXEL && box.y + box.height <= outer.y + outer.height + SUBPIXEL;
  // D1305 ③: an element taller than the viewport can never be "fully inside"; say so instead of reporting a placement the scene cannot fix.
  if (box && box.height > viewport.height + SUBPIXEL) return `${what} is an element taller than the viewport (${Math.ceil(box.height)} > ${viewport.height} px): assert its title or first item instead: ${JSON.stringify(box)}`;
  if (!box || !inside({ x: 0, y: 0, width: viewport.width, height: viewport.height })) return `${what} is not inside the viewport: ${JSON.stringify(box)}`;
  if (frame !== undefined && (!frame || !inside(frame))) return `${what} is cut off by its container: ${JSON.stringify({ box, frame })}`;
  return null;
}
