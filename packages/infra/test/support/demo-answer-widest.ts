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

/** A distinct label of 40 UTF-16 units, the longest the productMix `label` schema accepts. */
const mixLabel = (at: number) => `${"𝔸".repeat(19)}Z${at}`;
const mixProduct = (
  at: number,
  [unitPrice, unitVariableCost, resourcePerUnit, maxDemand]: string[],
) => ({ label: mixLabel(at), unitPrice, unitVariableCost, resourcePerUnit, maxDemand });
/** Two products that lose the field limit on every unit, filling the table to its 8 rows. */
const mixLosers = (from: number, count: number) =>
  Array.from({ length: count }, (_item, at) =>
    mixProduct(from + at, ["0.00", "1000000000.00", "9999.99", "1000000"]),
  );

/**
 * FAMA-24 (D993): productMix's widest contexts. Eight 40-unit labels with every figure at its
 * field limit: six ranked products the capacity cannot satisfy and two not produced; then the
 * ranking-not-optimal branch (a negative difference) scaled to the price limit.
 */
export const productMixWidest = () => ({
  products: [
    ...["0.01", "0.02", "9999.99", "9999.98", "1234.57", "0.03"].map((hours, at) =>
      mixProduct(at, ["1000000000.00", "0.01", hours, "1000000"]),
    ),
    ...mixLosers(6, 2),
  ],
  capacity: "1000000.00",
  fixedCosts: "1000000000000.00",
});
export const productMixWidestNotOptimal = () => ({
  products: [
    mixProduct(0, ["600000000.00", "0.00", "2.00", "1"]),
    mixProduct(1, ["800000000.00", "0.00", "3.00", "1"]),
    ...mixLosers(2, 6),
  ],
  capacity: "3.00",
  fixedCosts: "1000000000000.00",
});
/**
 * AUDIT-08 (D1158 ⑤): six ranked products whose whole demand the capacity covers (210000 of
 * 1000000 hours), so the ranking changes no quantity, and two not produced.
 */
export const productMixWidestAllMet = () => ({
  products: [
    ...["0.01", "0.02", "0.03", "0.04", "0.05", "0.06"].map((hours, at) =>
      mixProduct(at, ["1000000000.00", "0.01", hours, "1000000"]),
    ),
    ...mixLosers(6, 2),
  ],
  capacity: "1000000.00",
  fixedCosts: "1000000000000.00",
});
/** Eight products whose price equals their variable cost: nothing is ranked or produced. */
export const productMixWidestNoneRanked = () => ({
  products: Array.from({ length: 8 }, (_item, at) =>
    mixProduct(at, ["1000000000.00", "1000000000.00", "9999.99", "1000000"]),
  ),
  capacity: "1000000.00",
  fixedCosts: "1000000000000.00",
});

/**
 * AUDIT-12 (D1161) MA12-2: `inputs` whose last product sells at its variable cost, so the
 * products not produced include one with a unit contribution of exactly zero.
 */
export const withZeroMarginLast = (inputs: ReturnType<typeof productMixWidest>) => ({
  ...inputs,
  products: inputs.products.map((product, at, all) =>
    at === all.length - 1 ? { ...product, unitPrice: product.unitVariableCost } : product,
  ),
});

export const NUMBER = /^-?\d+(?:\.\d+)?$/u;
/** Every all-nines decimal up to 13 integer and 6 fraction digits, longest first. */
const nines = Array.from({ length: 13 }, (_d, d) =>
  Array.from(
    { length: 7 },
    (_f, f) => `${"9".repeat(13 - d)}${f < 6 ? `.${"9".repeat(6 - f)}` : ""}`,
  ),
)
  .flat()
  .sort((a, b) => b.length - a.length);

export type Leaf = { readonly path: readonly (string | number)[]; readonly value: string };

export function leaves(value: unknown, path: readonly (string | number)[] = []): Leaf[] {
  if (typeof value === "string") return [{ path, value }];
  if (Array.isArray(value)) return value.flatMap((item, at) => leaves(item, [...path, at]));
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([key, item]) => leaves(item, [...path, key]));
  return [];
}

export function withLeaf<T>(inputs: T, path: readonly (string | number)[], value: string): T {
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

/** Five rows and a 50% rate, every amount at its limit: four journal lines, 10-digit figures. */
export const deferredTaxBounds = () => {
  const max = "999999999.99";
  const row = (item: string) => ({
    item,
    openingCarrying: "0.00",
    openingTaxBase: "0.00",
    closingCarrying: "0.00",
    closingTaxBase: max,
  });
  const items = ["receivable", "inventory", "fixedAsset", "tradingFinancialAsset", "provision"];
  return {
    taxRate: "50.00",
    accountingProfit: max,
    nonDeductibleExpenses: max,
    exemptIncome: "0.00",
    items: items.map(row),
  };
};

/**
 * AUDIT-10 (D1159, FA11-3): the longest offset-to-zero answer found. A deductible and a taxable
 * difference each reverse from the limit, so both totals move by the same 10-digit amount; a
 * 33.33% rate adds the rounding sentence.
 */
export const deferredTaxOffsetBounds = () => {
  const max = "999999999.99";
  return {
    taxRate: "33.33",
    accountingProfit: "123456789.12",
    nonDeductibleExpenses: max,
    exemptIncome: "0.00",
    items: [
      {
        item: "receivable",
        openingCarrying: "0.00",
        openingTaxBase: max,
        closingCarrying: "0.00",
        closingTaxBase: "0.00",
      },
      {
        item: "fixedAsset",
        openingCarrying: max,
        openingTaxBase: "0.00",
        closingCarrying: "0.00",
        closingTaxBase: "0.00",
      },
    ],
  };
};

/** Five jobs in process, every amount at its limit over 0.01 budgeted hours: 20-digit figures. */
export const jobCostingBounds = () => {
  const max = "999999999.99";
  const job = {
    status: "inProcess",
    units: "1000000000",
    directMaterials: max,
    directLabour: max,
    labourHours: max,
  };
  return {
    budgetedOverhead: max,
    budgetedLabourHours: "0.01",
    actualOverhead: "0.00",
    jobs: Array.from({ length: 5 }, () => job),
  };
};
