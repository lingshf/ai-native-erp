// FAMA-93 (D1348): shared helpers for MA-43's core tests — the task book's sample and its
// variants, the page's calculation of a wire input, its field issues as "field code" (or the broken
// whole-set rule), and an oracle written from the task book's formulas, independent of the
// calculation's code: every quantity an exact fraction of yuan and pieces, compared by
// cross-multiplying and each shown value rounded once, half up (none is negative).
import {
  calculateSafetyStock,
  type SafetyStockFigures,
  type SafetyStockInput,
} from "@erp/core/contracts/safety-stock";

/** The task book's sample MA-43: N 12, Ku 4, Kc 3, demand 80–120 at 5 / 20 / 50 / 20 / 5%. */
export const sample: SafetyStockInput = {
  ordersPerYear: "12",
  stockoutCostPerUnit: "4",
  carryingCostPerUnit: "3",
  demand1: "80",
  probability1: "5",
  demand2: "90",
  probability2: "20",
  demand3: "100",
  probability3: "50",
  demand4: "110",
  probability4: "20",
  demand5: "120",
  probability5: "5",
};

/** The sample with only the given fields changed, as the task book's contrasts are written. */
export const variant = (changes: Partial<SafetyStockInput>): SafetyStockInput => ({
  ...sample,
  ...changes,
});

/** The five demand levels and the five probabilities, as the task book's contrasts list them. */
export const distribution = (demand: readonly string[], probability: readonly string[]) =>
  Object.fromEntries([
    ...demand.map((text, row) => [`demand${row + 1}`, text]),
    ...probability.map((text, row) => [`probability${row + 1}`, text]),
  ]) as Partial<SafetyStockInput>;

/** The figures of a valid input that keeps both whole-set rules. */
export function figuresOf(input: SafetyStockInput): SafetyStockFigures {
  const result = calculateSafetyStock(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<SafetyStockInput>): string[] {
  const result = calculateSafetyStock(input as SafetyStockInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** "1440.00" → "1,440.00", as the answers group. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** An exact non-negative fraction numerator / denominator. */
export type Fraction = readonly [bigint, bigint];
export const add = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d + c * b, b * d];
export const sub = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d - c * b, b * d];
export const mul = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * c, b * d];
export const less = ([a, b]: Fraction, [c, d]: Fraction) => a * d < c * b;
export const equal = ([a, b]: Fraction, [c, d]: Fraction) => a * d === c * b;
export const positive = ([a]: Fraction) => a > 0n;
export const ZERO: Fraction = [0n, 1n];

/** A text with up to two places as a fraction of `scale` (100 for yuan, 10,000 for a share). */
function fractionOf(text: string, scale: bigint): Fraction {
  const [whole = "0", places = ""] = text.trim().split(".");
  return [BigInt(whole + places.padEnd(2, "0")), scale];
}

/** A fraction rounded once to hundredths, half up, as a two-place decimal string. */
function shown([numerator, denominator]: Fraction): string {
  const hundredths = (200n * numerator + denominator) / (2n * denominator);
  return `${hundredths / 100n}.${String(hundredths % 100n).padStart(2, "0")}`;
}

/** The task book's exact values: the first whole-set rule broken, or every candidate option. */
export function exactOf(input: SafetyStockInput) {
  const row = [1, 2, 3, 4, 5] as const;
  const d = row.map((i): Fraction => [BigInt(input[`demand${i}`].trim()), 1n]);
  const p = row.map((i) => fractionOf(input[`probability${i}`], 10_000n));
  const [N, Ku, Kc] = [input.ordersPerYear, input.stockoutCostPerUnit, input.carryingCostPerUnit];
  if (!equal(p.reduce(add, ZERO), [1n, 1n])) return { rule: "probability_sum" } as const;
  if (d.some((level, i) => i > 0 && !less(d[i - 1] ?? ZERO, level)))
    return { rule: "levels_not_increasing" } as const;
  const levels = d.map((demand, i) => ({ demand, probability: p[i] ?? ZERO }));
  const mean = levels.reduce((sum, l) => add(sum, mul(l.demand, l.probability)), ZERO);
  const points = [
    mean,
    ...levels.filter((l) => positive(l.probability) && less(mean, l.demand)).map((l) => l.demand),
  ];
  const options = points.map((R) => {
    const S = levels.reduce((sum, l) => {
      const short = sub(l.demand, R);
      return positive(short) ? add(sum, mul(short, l.probability)) : sum;
    }, ZERO);
    const B = sub(R, mean);
    const SC = mul(mul(fractionOf(Ku, 100n), S), fractionOf(N, 100n));
    const CC = mul(B, fractionOf(Kc, 100n));
    return { B, R, S, SC, CC, TC: add(SC, CC) };
  });
  const lowestIndex = options.reduce(
    (best, option, i) => (less(option.TC, options[best]?.TC ?? ZERO) ? i : best),
    0,
  );
  return { levels, mean, options, lowestIndex } as const;
}
export type ExactOption = Exclude<ReturnType<typeof exactOf>, { rule: string }>["options"][number];

/** What the task book says the page shows, or the first whole-set rule broken. */
export function oracleOf(input: SafetyStockInput) {
  const exact = exactOf(input);
  if ("rule" in exact) return { status: "invalid", issues: [{ path: [], code: exact.rule }] };
  const { mean, options, lowestIndex } = exact;
  const lowest = options[lowestIndex];
  if (!lowest) throw new Error("no candidate");
  const figures = (o: ExactOption) => ({
    safetyStock: shown(o.B),
    reorderPoint: shown(o.R),
    expectedShortage: shown(o.S),
    stockoutCost: shown(o.SC),
    carryingCost: shown(o.CC),
    totalCost: shown(o.TC),
  });
  return {
    status: "calculated",
    meanDemand: shown(mean),
    options: options.map(figures),
    lowest: figures(lowest),
    lowestIndex,
    tie: options.filter((o) => equal(o.TC, lowest.TC)).length > 1,
    claims: {
      safetyStock: positive(lowest.B) ? "positive" : "none",
      stockout: positive(lowest.S) ? "remaining" : "none",
    },
  };
}
