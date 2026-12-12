// AUDIT-13 (D1165): what the claim-preserving search may change in a scope's inputs, and how.
import type { SearchEntry, SearchOptions } from "./demo-answer-search.ts";
import { leaves, NUMBER, withLeaf } from "./demo-answer-widest.ts";

const MAX_WHOLE_DIGITS = 20;

/** mulberry32: a small seeded generator, so a run is the same on every machine. */
export function seededRandom(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { below: (count: number) => Math.floor(next() * count) };
}
type Random = ReturnType<typeof seededRandom>;

const digits = (random: Random, count: number, leading = false) =>
  Array.from({ length: count }, (_d, at) =>
    String(leading && at === 0 && count > 1 ? 1 + random.below(9) : random.below(10)),
  ).join("");

/**
 * One numeric leaf changed, its sign and decimal places kept: all nines of the same width, a
 * power of ten, zero, or random digits of a random width, never wider than `maxWhole` digits.
 */
export function mutate(value: string, maxWhole: number, random: Random): string {
  const sign = value.startsWith("-") ? "-" : "";
  const [whole = "", fraction = ""] = value.slice(sign.length).split(".");
  const kind = random.below(4);
  const newWhole = [
    () => "9".repeat(whole.length),
    () => `1${"0".repeat(random.below(maxWhole))}`,
    () => "0",
    () => digits(random, 1 + random.below(maxWhole), true),
  ][kind]?.() as string;
  const newFraction = kind === 0 ? "9".repeat(fraction.length) : digits(random, fraction.length);
  const result = fraction ? `${newWhole}.${newFraction}` : newWhole;
  return /[1-9]/u.test(result) ? sign + result : result;
}

export type NumericLeaf = {
  readonly path: readonly (string | number)[];
  readonly maxWhole: number;
};

type Leaf = { readonly path: readonly (string | number)[]; readonly value: string };

/** A numeric field, not a label that happens to be digits: its schema refuses a word there. */
const isNumericField =
  (entry: SearchEntry, inputs: unknown, options: SearchOptions) =>
  ({ path, value }: Leaf) =>
    NUMBER.test(value) && !options.accepts(entry, withLeaf(inputs, path, "word"));

/**
 * The most whole digits the schema takes at `leaf`: the widest width where all nines or the
 * power of ten (a bound such as "at most 1000000000" takes only the latter) is accepted. Digit and
 * value bounds only tighten as the width grows, so the probe stops at the first refused width.
 */
function maxWholeDigits(entry: SearchEntry, inputs: unknown, leaf: Leaf, options: SearchOptions) {
  const sign = leaf.value.startsWith("-") ? "-" : "";
  const [whole = "", fraction] = leaf.value.slice(sign.length).split(".");
  const accepts = (digits: string) =>
    options.accepts(
      entry,
      withLeaf(
        inputs,
        leaf.path,
        `${sign}${digits}${fraction === undefined ? "" : `.${fraction}`}`,
      ),
    );
  const takes = (width: number) =>
    accepts("9".repeat(width)) || accepts(`1${"0".repeat(width - 1)}`);
  let maxWhole = whole.length;
  while (maxWhole < MAX_WHOLE_DIGITS && takes(maxWhole + 1)) maxWhole++;
  return maxWhole;
}

/** Every numeric field of `inputs`, with the most whole digits the scope's schema takes there. */
export function numericLeaves(entry: SearchEntry, inputs: unknown, options: SearchOptions) {
  return leaves(inputs)
    .filter(isNumericField(entry, inputs, options))
    .map(
      (leaf): NumericLeaf => ({
        path: leaf.path,
        maxWhole: maxWholeDigits(entry, inputs, leaf, options),
      }),
    );
}
