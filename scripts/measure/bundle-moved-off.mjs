// D1276 ⑤: `--moved-off-first-screen <chunkKey>` judges a build whose one shared chunk left the first
// screen by the route totals and the all-chunk sum instead of each route's and chunk's ±0.
import { usageError } from "./bundle-errors.mjs";
import {
  bytesOf,
  firstScreenClosure,
  routeKeys,
  routeTotalBytes,
  sorted,
  staticClosure,
} from "./bundle-graph.mjs";

export const MOVED_OFF_FLAG = "--moved-off-first-screen";
// D1276 ⑤ (c): the only chunk that may be moved: zod + `contracts/shell`. A new key needs a new TL ruling.
export const MOVED_OFF_WHITELIST = Object.freeze(["_shell.js"]);
// D1276 ⑤ (a): the most each route's "first screen + route" and the sum of all JS chunks may grow.
const MOVED_OFF_LIMIT = Object.freeze({ text: "+64", min: -Infinity, max: 64 });

export function parseMovedOffKey(value) {
  if (MOVED_OFF_WHITELIST.includes(value)) return value;
  const allowed = MOVED_OFF_WHITELIST.join(", ");
  throw usageError(
    `${MOVED_OFF_FLAG}: "${value}" is not whitelisted (D1276 ⑤ (c): only ${allowed})`,
  );
}

// D1276 ⑤ (a): the chunk is new in head and outside head's first screen, so exactly it was moved.
export function assertMovedOff(base, head, key) {
  const problems = [
    [base.chunks.has(key), "already exists in base"],
    [!head.chunks.has(key), "is not a chunk of head"],
    [head.chunks.has(key) && firstScreenClosure(head).has(key), "is still on head's first screen"],
  ];
  const problem = problems.find(([found]) => found);
  if (problem) throw usageError(`${MOVED_OFF_FLAG}: ${key} ${problem[1]}`);
}

const allJsKeys = (build) =>
  [...build.chunks].filter(([, chunk]) => chunk.file.endsWith(".js")).map(([key]) => key);

// A route only one side has costs that side's first screen alone on the other.
function routeTotalValue(build, route, firstScreen) {
  return build.chunks.has(route)
    ? routeTotalBytes(build, route, firstScreen)
    : bytesOf(build, firstScreen);
}

// Budget items replacing every route and JS chunk item: one "first screen + route" per lazy route
// and one sum of all JS chunks, each within MOVED_OFF_LIMIT.
export function movedOffItems(base, head) {
  const sides = [base, head].map((build) => ({ build, firstScreen: firstScreenClosure(build) }));
  const item = (kind, key, value) => {
    const [before, after] = sides.map(value);
    const raw = { rawBase: before.raw, rawHead: after.raw };
    return { kind, key, base: before.gzip, head: after.gzip, ...raw, limit: MOVED_OFF_LIMIT };
  };
  const routes = sorted(new Set([...routeKeys(base), ...routeKeys(head)]));
  return [
    ...routes.map((route) =>
      item("route-total", route, (side) => routeTotalValue(side.build, route, side.firstScreen)),
    ),
    item("chunk-total", "all JS chunks", (side) => bytesOf(side.build, allJsKeys(side.build))),
  ];
}

// D1276 ⑤ (a): the PR shows the moved chunk's bytes and how many lazy routes load it statically.
export function movedOffLines(head, key) {
  const { raw, gzip } = bytesOf(head, [key]);
  const routes = routeKeys(head);
  const users = routes.filter((route) => staticClosure(head, [route]).has(key)).length;
  return [
    "## Moved off the first screen (D1276 ⑤)",
    `${key}: raw ${raw} B, masked gzip-9 ${gzip} B; static closure of ${users} / ${routes.length} lazy routes`,
  ];
}
