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
// D1276 ⑤ (c): the only chunk that may be moved (zod + `contracts/shell`), with the web dynamic entry that
// only re-exports it (it keeps Rolldown's runtime in the entry chunk). A new key needs a new TL ruling.
const MOVED_OFF_ENTRIES = Object.freeze({ "_shell.js": "src/shell-contract-entry.ts" });
export const MOVED_OFF_WHITELIST = Object.freeze(Object.keys(MOVED_OFF_ENTRIES));
// A re-export entry is a single `export{…}from"…"` statement; anything larger carries code of its own.
const REEXPORT_ENTRY_MAX_RAW = 128;
const SPLIT_RUNTIME = /^_rolldown-runtime\b/;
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

// TL ruling on D1276 ⑤ (a): the re-export entry stays a bare re-export of the moved chunk, and Rolldown's
// runtime does not split into a first-screen chunk of its own.
function movedOffGuards(head, key) {
  const entryKey = MOVED_OFF_ENTRIES[key];
  const entry = head.chunks.get(entryKey);
  const reexportOnly =
    entry?.isDynamicEntry === true &&
    entry.imports.length === 1 &&
    entry.imports[0] === key &&
    bytesOf(head, [entryKey]).raw <= REEXPORT_ENTRY_MAX_RAW;
  const runtimeSplit = [...firstScreenClosure(head)].some((chunk) => SPLIT_RUNTIME.test(chunk));
  return [
    {
      rule: `${entryKey} only re-exports ${key} (≤ ${REEXPORT_ENTRY_MAX_RAW} B raw)`,
      pass: reexportOnly,
    },
    { rule: "no _rolldown-runtime chunk on the first screen", pass: !runtimeSplit },
  ];
}

// D1276 ⑤ (a): the PR shows the moved chunk's bytes and how many lazy routes load it statically;
// a failed guard counts as a budget failure.
export function movedOffReport(head, key) {
  const { raw, gzip } = bytesOf(head, [key]);
  const routes = routeKeys(head).filter((route) => route !== MOVED_OFF_ENTRIES[key]);
  const users = routes.filter((route) => staticClosure(head, [route]).has(key)).length;
  const guards = movedOffGuards(head, key);
  const lines = [
    "## Moved off the first screen (D1276 ⑤)",
    `${key}: raw ${raw} B, masked gzip-9 ${gzip} B; static closure of ${users} / ${routes.length} lazy routes`,
    ...guards.map(({ rule, pass }) => `guard ${rule}: ${pass ? "PASS" : "FAIL"}`),
  ];
  return { lines, failures: guards.filter(({ pass }) => !pass).length };
}
