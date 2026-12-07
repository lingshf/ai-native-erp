// AI-LEN-01 (D990): the widest inputs a calculator still accepts, for the demo answer length guard.

/** Distinct names of 40 astral characters: 80 UTF-16 units, the longest a calculator name can be. */
export const longName = (at: number) => "𝔸".repeat(39) + String.fromCodePoint(0x1d7ce + at);

/** activityCosting's 10 × 10 tables of longest names at the input bounds (D933 ⑦). */
export const activityCostingLongest = () => ({
  products: Array.from({ length: 10 }, (_item, at) => ({
    name: longName(at),
    units: "0.000001",
    unitDirectCost: "1000000000000",
    laborHours: at === 0 ? "1000000000" : "0.000001",
  })),
  activities: Array.from({ length: 10 }, (_item, at) => ({
    name: longName(at),
    cost: "1000000000000",
    driver: longName(at),
    usage: Array.from({ length: 10 }, (_use, of) => (of === at ? "1000000000" : "0.000001")),
  })),
});

const NUMBER = /^-?\d+(?:\.\d+)?$/u;
/** Every all-nines decimal up to 13 integer and 6 fraction digits, longest first. */
const nines = Array.from({ length: 13 }, (_d, d) =>
  Array.from(
    { length: 7 },
    (_f, f) => `${"9".repeat(13 - d)}${f < 6 ? `.${"9".repeat(6 - f)}` : ""}`,
  ),
)
  .flat()
  .sort((a, b) => b.length - a.length);

type Leaf = { readonly path: readonly (string | number)[]; readonly value: string };

function leaves(value: unknown, path: readonly (string | number)[] = []): Leaf[] {
  if (typeof value === "string") return [{ path, value }];
  if (Array.isArray(value)) return value.flatMap((item, at) => leaves(item, [...path, at]));
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([key, item]) => leaves(item, [...path, key]));
  return [];
}

function withLeaf<T>(inputs: T, path: readonly (string | number)[], value: string): T {
  const [head, ...rest] = path;
  if (head === undefined) return value as T;
  const copy = (Array.isArray(inputs) ? [...inputs] : { ...inputs }) as Record<
    string | number,
    unknown
  >;
  copy[head] = withLeaf(copy[head], rest, value);
  return copy as T;
}

function candidates(value: string, at: number): readonly string[] {
  if (!NUMBER.test(value)) return [longName(at)];
  return value.startsWith("-") ? nines.map((digits) => `-${digits}`) : nines;
}

/**
 * Each string field in turn, in document order, set to the longest value `accepts` still takes:
 * an all-nines decimal for a number, an 80-unit name for text; a field no candidate fits keeps
 * its value. The result is valid by construction and its figures have the most digits the
 * calculator allows from that starting sample.
 */
export function widest<T>(inputs: T, accepts: (inputs: T) => boolean): T {
  let current = inputs;
  leaves(inputs).forEach(({ path, value }, at) => {
    const fit = candidates(value, at).find((candidate) =>
      accepts(withLeaf(current, path, candidate)),
    );
    if (fit !== undefined) current = withLeaf(current, path, fit);
  });
  return current;
}
