// Geometry of the "is it on screen" rule shared by every ✦ scene (D1022 ⑤); no browser needed, so the rejection can be rehearsed.

/** Gap kept between a revealed element's bottom edge and the viewport bottom, so the content above it shows with it. */
export const REVEAL_MARGIN = 120;

/**
 * Returns why `box` is not fully inside `viewport` (and inside `frame`, a scroll container's box, when given), or null.
 * `box` and `frame` are Playwright bounding boxes; null means the element has no box, undefined `frame` means no container check.
 */
export function placementProblem(what, box, viewport, frame) {
  const inside = (outer) => box.x >= outer.x && box.y >= outer.y && box.x + box.width <= outer.x + outer.width && box.y + box.height <= outer.y + outer.height;
  if (!box || !inside({ x: 0, y: 0, width: viewport.width, height: viewport.height })) return `${what} is not inside the viewport: ${JSON.stringify(box)}`;
  if (frame !== undefined && (!frame || !inside(frame))) return `${what} is cut off by its container: ${JSON.stringify({ box, frame })}`;
  return null;
}
