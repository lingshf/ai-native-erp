// FAMA-56 (D1195) AC 1–2: over 20,000 seeded random inputs (seed 56, as the PO's recomputation)
// the page's figures equal an independent exact-fraction oracle written from the task book's
// formulas, the two shown weights add up to 100.00, the DDM estimate is never shown below g, and
// the claims follow the shown figures — all four checked on one computation per input.
import type { CostOfCapitalFigures, CostOfCapitalInput } from "@erp/core/application";
import { costOfCapitalRanges } from "@erp/core/contracts/cost-of-capital";
import { describe, expect, it } from "vitest";
import { figuresOf } from "../support/cost-of-capital.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
type Field = keyof CostOfCapitalInput;
type Units = Record<Field, bigint>;
const fields = Object.keys(costOfCapitalRanges) as Field[];
const RUNS = 20_000;

/** n / d rounded half away from zero, d > 0; written apart from exact-decimal.ts. */
function nearest(n: bigint, d: bigint): bigint {
  const magnitude = (2n * (n < 0n ? -n : n) + d) / (2n * d);
  return n < 0n ? -magnitude : magnitude;
}
const units = (value: string) => BigInt(value.replace(".", ""));
const min = (a: bigint, b: bigint) => (a < b ? a : b);

/** A field in its range: often small, so the rounding cents are reached, sometimes the bounds. */
function randomField(next: Next, field: Field): bigint {
  const [low, high] = costOfCapitalRanges[field];
  const pick = next(10n);
  if (pick === 0n) return low;
  if (pick === 1n) return high;
  const scale = 10n ** (1n + next(BigInt(String(high).length)));
  return low + next(min(high - low, scale) + 1n);
}

/** A valid input: Rm raised to Rf when below it, one in eight without debt. */
function randomInput(next: Next): CostOfCapitalInput {
  const values = Object.fromEntries(fields.map((field) => [field, randomField(next, field)]));
  const v = values as Units;
  if (v.marketReturn < v.riskFree) v.marketReturn = v.riskFree;
  if (next(8n) === 0n) v.debtValue = 0n;
  return Object.fromEntries(fields.map((field) => [field, twoPlaces(v[field])])) as never;
}

/** The task book's formulas in 0.01 units, one rational each (D1195 ②). */
function oracle(input: CostOfCapitalInput) {
  const v = Object.fromEntries(fields.map((field) => [field, units(input[field])]));
  const { riskFree: rf, beta, marketReturn: rm, dividend: d1, price: p0, growth: g } = v as Units;
  const { debtRate: rd, taxRate: tax, debtValue: debt, equityValue: equity } = v as Units;
  const capm = nearest(100n * rf + beta * (rm - rf), 100n);
  const ddm = nearest(d1 * 10_000n + g * p0, p0);
  const after = nearest(rd * (10_000n - tax), 10_000n);
  const total = debt + equity;
  const debtWeight = nearest(debt * 10_000n, total);
  const wacc = (cost: bigint) => twoPlaces(nearest(debt * after + equity * cost, total));
  return {
    equityCapm: twoPlaces(capm),
    equityDdm: twoPlaces(ddm),
    afterTaxDebt: twoPlaces(after),
    debtWeight: twoPlaces(debtWeight),
    waccCapm: wacc(capm),
    waccDdm: wacc(ddm),
    taxShield: twoPlaces(nearest(debt * (rd - after), total)),
  };
}

const next = seededGenerator(56);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));

/** The claims the task book derives from the shown figures and the debt value. */
function expectedClaims(input: CostOfCapitalInput, shown: CostOfCapitalFigures) {
  const [capm, ddm, after] = [shown.equityCapm, shown.equityDdm, shown.afterTaxDebt].map(units);
  const cheaper = after < min(capm, ddm);
  const debt = units(input.debtValue) === 0n ? "absent" : cheaper ? "cheaper" : "notCheaper";
  const equityGap = capm === ddm ? "equal" : capm > ddm ? "capmHigher" : "ddmHigher";
  return { debt, equityGap };
}

describe("MA-23 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures, weights adding to 100.00, DDM ≥ g, claims from shown", () => {
    inputs.forEach((input, index) => {
      const figures = figuresOf(input);
      const at = `input #${index} ${JSON.stringify(input)}`;
      expect(figures, at).toMatchObject(oracle(input));
      expect(units(figures.debtWeight) + units(figures.equityWeight), at).toBe(10_000n);
      expect(units(figures.equityDdm) >= units(input.growth), at).toBe(true);
      expect(figures.claims, at).toEqual(expectedClaims(input, figures));
    });
  });
});
