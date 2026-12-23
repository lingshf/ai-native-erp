// Geometry of the "is it on screen" rule shared by every ✦ scene (D1022 ⑤); no browser needed, so the rejection can be rehearsed.

/** Gap kept between a revealed element's bottom edge and the viewport bottom, so the content above it shows with it. */
export const REVEAL_MARGIN = 120;

/** Layout rounds a scrolled cell to a fraction of a pixel (a card scrolled to its end leaves 0.16 px of the last cell past the frame); that is not a cut. */
const SUBPIXEL = 0.5;

/**
 * How a table that is not fully in view vertically is brought on screen (v0.51.0 gate 2: an 808 px table at y 168 in a 900 px viewport), or null when it is
 * already inside or has no box. A table no taller than the viewport is scrolled so its top sits `margin` = min(REVEAL_MARGIN, viewport height - table height)
 * px below the viewport top, then the whole table gets the full check ("fit"). Only a table taller than the viewport can never be fully inside: it is
 * scrolled to REVEAL_MARGIN and only its header row and first data row are asserted ("tall", the D1305 ③ case).
 */
export function tableRevealPlan(box, viewport, bar = 0) {
  if (!box || (box.y >= bar - SUBPIXEL && box.y + box.height <= viewport.height + SUBPIXEL)) return null;
  // v0.53.0 run 5 (FA-40, 856 px in a 900 px viewport under the 48 px top bar): an element that cannot fit below the bar is "tall" even though it is shorter than the viewport.
  if (box.height > viewport.height - bar + SUBPIXEL) return { kind: "tall", margin: REVEAL_MARGIN };
  return { kind: "fit", margin: Math.max(bar, Math.min(REVEAL_MARGIN, viewport.height - box.height)) };
}

/**
 * Gap between a bottom-revealed element and the viewport bottom (v0.51.0 run 3: with the ✦ panel open the quote region was 772 px high and REVEAL_MARGIN put its top at y 8, under
 * the 48 px top bar). An element that fits below the top bar (`barHeight`) keeps min(REVEAL_MARGIN, free room), so its top never goes under the bar; a taller one keeps REVEAL_MARGIN.
 */
export function bottomRevealMargin(height, viewportHeight, barHeight) {
  const room = viewportHeight - barHeight - height;
  return room >= 0 ? Math.min(REVEAL_MARGIN, room) : REVEAL_MARGIN;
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
