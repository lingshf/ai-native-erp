// Budget items, limits and budget flags (D454 / D460): what is measured and whether it passes.
import { usageError } from "./bundle-errors.mjs";
import { MOVED_OFF_FLAG, movedOffItems, parseMovedOffKey } from "./bundle-moved-off.mjs";
import {
  bytesOf,
  fileBytes,
  firstScreenClosure,
  jsBytes,
  NO_BYTES,
  routeAddedBytes,
  routeKeys,
  sorted,
  unhashedName,
} from "./bundle-graph.mjs";

const DEFAULT_LIMIT = Object.freeze({ text: "±0", min: 0, max: 0 });

function measuredSide(build) {
  const cssFiles = [...build.chunks.values()].flatMap((chunk) => chunk.css);
  const css = new Map(cssFiles.map((file) => [unhashedName(file), file]));
  return { build, firstScreen: firstScreenClosure(build), css };
}
const has = (side, key) => side.build.chunks.has(key);
const firstScreenValue = (side) => bytesOf(side.build, side.firstScreen);
const routeValue = (side, key) =>
  has(side, key) ? routeAddedBytes(side.build, key, side.firstScreen) : NO_BYTES;
const chunkValue = (side, key) => (has(side, key) ? jsBytes(side.build, key) : NO_BYTES);
const cssValue = (side, key) =>
  side.css.has(key) ? fileBytes(side.build, side.css.get(key)) : NO_BYTES;
const chunksOutsideFirstScreen = (side) =>
  [...side.build.chunks]
    .filter(([key, chunk]) => chunk.file.endsWith(".js") && !side.firstScreen.has(key))
    .map(([key]) => key);

// D1324: raw growth does not drift with the compression context, so --first-screen-raw judges the
// first screen's raw bytes as an item of its own; base / head carry the raw bytes it is decided on.
const firstScreenRawRow = ({ rawBase, rawHead }) => ({
  kind: "first-screen-raw",
  key: "first-screen-raw",
  base: rawBase,
  head: rawHead,
  rawBase,
  rawHead,
});

// Budget items: the first screen, every lazy route, every JS chunk outside the first screen, every CSS
// file. base / head are masked gzip-9 (budgets decide on them); rawBase / rawHead are for reference.
// Only with --first-screen-raw, the first screen's raw bytes follow as one more item (D1324).
// D1276 ⑤: with a moved-off chunk, route totals and the all-chunk sum replace the route and JS chunk items.
export function budgetItems(base, head, budgets) {
  const { movedOff } = budgets;
  const sides = [measuredSide(base), measuredSide(head)];
  const [b, h] = sides;
  const row = (kind, key, value) => {
    const [before, after] = [value(b, key), value(h, key)];
    const raw = { rawBase: before.raw, rawHead: after.raw };
    return { kind, key, base: before.gzip, head: after.gzip, ...raw };
  };
  const keysOf = (pick) => sorted(new Set(sides.flatMap(pick)));
  const routesAndChunks = movedOff
    ? movedOffItems(base, head)
    : [
        ...keysOf((side) => routeKeys(side.build)).map((key) => row("route", key, routeValue)),
        ...keysOf(chunksOutsideFirstScreen).map((key) => row("chunk", key, chunkValue)),
      ];
  const firstScreen = row("first-screen", "first-screen", firstScreenValue);
  const firstScreenRaw =
    budgets["first-screen-raw"].size > 0 ? [firstScreenRawRow(firstScreen)] : [];
  return [
    firstScreen,
    ...firstScreenRaw,
    ...routesAndChunks,
    ...keysOf((side) => [...side.css.keys()]).map((key) => row("chunk", key, cssValue)),
  ];
}

// A limit is "+N" (growth up to N B, any shrink) or "±N" / "N" (|Δ| ≤ N B).
export function parseLimit(text) {
  const match = /^(\+|±)?(\d+)$/.exec(text ?? "");
  if (!match) throw usageError(`invalid limit "${text}": use +N, ±N or N bytes`);
  const bytes = Number(match[2]);
  return { text, min: match[1] === "+" ? -Infinity : -bytes, max: bytes };
}

// D454 / D460: each item passes within its limit (default ±0); --d454 also passes a D454 first screen.
// The exemption is for the gzip item only: D454 itself requires raw ±0, so first-screen-raw is judged as is.
export function checkBudgets(items, budgets, d454Pass = false) {
  const known = new Set(items.map((item) => `${item.kind}:${item.key}`));
  const requested = ["chunk", "route"].flatMap((kind) =>
    [...budgets[kind].keys()].map((key) => `${kind}:${key}`),
  );
  const missing = requested.find((id) => !known.has(id));
  if (missing) throw usageError(`--${missing.replace(":", " ")}: no such item in either build`);
  return items.map((item) => {
    const delta = item.head - item.base;
    const limit = budgets[item.kind]?.get(item.key) ?? item.limit ?? DEFAULT_LIMIT;
    const withinLimit = delta >= limit.min && delta <= limit.max;
    const d454Exempt = item.kind === "first-screen" && budgets.d454 && d454Pass;
    return { ...item, delta, limit: limit.text, pass: withinLimit || d454Exempt };
  });
}

const BUDGET_FLAGS = {
  "--first-screen": (budgets, value) =>
    budgets["first-screen"].set("first-screen", parseLimit(value)),
  "--first-screen-raw": (budgets, value) =>
    budgets["first-screen-raw"].set("first-screen-raw", parseLimit(value)),
  "--chunk": (budgets, value) => addKeyedLimit(budgets.chunk, "--chunk", value),
  "--route": (budgets, value) => addKeyedLimit(budgets.route, "--route", value),
  [MOVED_OFF_FLAG]: (budgets, value) => {
    budgets.movedOff = parseMovedOffKey(value);
  },
};
function splitKeyedLimit(flag, value) {
  const separator = value?.lastIndexOf("=") ?? -1;
  if (separator <= 0) throw usageError(`${flag} needs <key>=<limit>, got "${value}"`);
  return { key: value.slice(0, separator), limit: value.slice(separator + 1) };
}
function addKeyedLimit(target, flag, value) {
  const { key, limit } = splitKeyedLimit(flag, value);
  target.set(key, parseLimit(limit));
}

export const isBudgetFlag = (token) => token === "--d454" || Object.hasOwn(BUDGET_FLAGS, token);

// D1239: --budget-input separators are exactly these four ASCII characters, shared with the
// workflow's `trimmed`; U+FEFF, U+00A0 and other characters are tokens, not whitespace.
const BUDGET_INPUT_WHITESPACE = /[ \t\n\r]+/;
const BUDGET_INPUT_KEY = /^[A-Za-z0-9._/@][A-Za-z0-9._/@-]*$/;

// Flags without a <key>= part: each names one item, so the flag itself identifies it.
const UNKEYED_BUDGET_FLAGS = new Set(["--first-screen", "--first-screen-raw", MOVED_OFF_FLAG]);

function budgetInputItem(flag, value) {
  if (UNKEYED_BUDGET_FLAGS.has(flag)) return flag;
  const { key } = splitKeyedLimit(flag, value);
  if (!BUDGET_INPUT_KEY.test(key)) {
    throw usageError(
      `--budget-input: key "${key}" may only use A-Z a-z 0-9 . _ / @ - and not start with -`,
    );
  }
  return `${flag} ${key}`;
}

// D1239: splits the workflow's budgets text into the argv of the budget flags; only those flags
// are allowed, each item at most once. Limits are left to parseBudgetArgs.
export function parseBudgetInput(text) {
  const tokens = text.split(BUDGET_INPUT_WHITESPACE).filter((token) => token !== "");
  const seen = new Set();
  for (let index = 0; index < tokens.length; index += 1) {
    const flag = tokens[index];
    if (!isBudgetFlag(flag)) throw usageError(`--budget-input: "${flag}" is not a budget flag`);
    const item = flag === "--d454" ? flag : budgetInputItem(flag, tokens[++index]);
    if (seen.has(item)) throw usageError(`--budget-input: ${item} is given twice`);
    seen.add(item);
  }
  return tokens;
}

// Takes the budget flags out of argv; every other token is returned in `rest` for the caller.
export function parseBudgetArgs(argv) {
  const budgets = {
    d454: false,
    movedOff: undefined,
    "first-screen": new Map(),
    "first-screen-raw": new Map(),
    chunk: new Map(),
    route: new Map(),
  };
  const rest = [];
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--d454") budgets.d454 = true;
    else if (BUDGET_FLAGS[flag]) BUDGET_FLAGS[flag](budgets, argv[++index]);
    else rest.push(flag);
  }
  return { budgets, rest };
}
