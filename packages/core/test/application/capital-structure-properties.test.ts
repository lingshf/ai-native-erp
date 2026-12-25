// FAMA-99 (D1365) AC 1 and 3: over 4,000 seeded random inputs (seed 99, drawn as the PO's
// recompute script draws them: EBIT up to eleven digits of cents or a round sum, Rf and Rm mostly
// a few percent apart, T at 0, 15%, 25% or anything to 50%, and each plan's debt mostly a multiple
// of half the EBIT) the page's result agrees with an oracle written from the task book's
// formulas, independent of the calculation's code: Ks = Rf + β(Rm − Rf),
// S = (EBIT − D × Kd)(1 − T) ÷ Ks, V = D + S and WACC = Kd(1 − T) × D ÷ V + Ks × S ÷ V. Every
// value is rounded once, half away from zero; WACC × V is exactly EBIT(1 − T), so the plan with
// the highest value is the one with the lowest cost; the claims are judged on exact fractions and
// every figure fits the task book's widths (宽度). The claims module is also checked directly
// where values tie or differ only beyond any display.
import {
  calculateCapitalStructure as calculate,
  type CapitalStructureInput,
  type CapitalStructurePlanFigures,
  capitalStructureTiedPlans as tiedPlans,
} from "@erp/core/contracts/capital-structure";
import { describe, expect, it } from "vitest";
import { capitalStructurePlanExact } from "../../src/contracts/capital-structure-calc.ts";
import { capitalStructureClaims } from "../../src/contracts/capital-structure-claims.ts";
import { capitalStructureUnits } from "../../src/contracts/capital-structure-fields.ts";
import { groupedDecimal } from "../../src/contracts/grouped-decimal.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
type Fraction = readonly [bigint, bigint];
const RUNS = 4_000;
const MONEY_MAX = 99_999_999_999n;
const R = 10_000n;
const planNames = ["plan1", "plan2", "plan3"] as const;
const planKeys = ["costOfEquity", "equityValue", "enterpriseValue", "weightedAverageCost"] as const;

const atMost = (value: bigint, max: bigint) => (value > max ? max : value);
/** A whole number from `low` to `high`. */
const between = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** One random input in its units (cents, 0.01%, beta in hundredths), as the script draws it. */
function draw(next: Next) {
  const ebit = atMost(
    next(10n) < 3n
      ? between(next, 1n, 10n ** between(next, 4n, 11n))
      : between(next, 1n, 50n) * 10n ** between(next, 5n, 8n),
    MONEY_MAX,
  );
  const riskFree = next(10n) < 3n ? between(next, 0n, 2_000n) : between(next, 200n, 800n);
  const marketReturn = atMost(
    next(10n) < 3n ? between(next, 0n, 4_000n) : riskFree + between(next, 1n, 1_000n),
    4_000n,
  );
  const taxRate = [0n, 1_500n, 2_500n, between(next, 0n, 5_000n)][Number(next(4n))];
  const plans = Array.from({ length: 3 }, () => ({
    debt: atMost(
      next(10n) < 1n ? between(next, 0n, MONEY_MAX) : (ebit * between(next, 0n, 12n)) / 2n,
      MONEY_MAX,
    ),
    debtRate: next(10n) < 3n ? between(next, 0n, 3_000n) : between(next, 300n, 1_200n),
    beta: next(10n) < 3n ? between(next, 1n, 500n) : between(next, 60n, 250n),
  }));
  return { ebit, taxRate, riskFree, marketReturn, plans };
}
type Drawn = ReturnType<typeof draw>;
type DrawnPlan = Drawn["plans"][number];
/** A drawn input as text for failure messages; JSON cannot write a bigint. */
const described = (v: Drawn) =>
  JSON.stringify(v, (_, value) => (typeof value === "bigint" ? String(value) : value));

/** The drawn input as the page sends it: each value to two places, plan fields numbered. */
function asInput({ plans, ...market }: Drawn): CapitalStructureInput {
  const planFields = plans.flatMap((plan, at) =>
    Object.entries(plan).map(([key, value]) => [`${key}${at + 1}`, value] as const),
  );
  const entries = [...Object.entries(market), ...planFields];
  const texts = entries.map(([key, value]) => [key, twoPlaces(value)]);
  return Object.fromEntries(texts) as CapitalStructureInput;
}

/** One plan's exact values: Ks and WACC in 0.01%, S and V in cents. */
function planOf(v: Drawn, { debt, debtRate, beta }: DrawnPlan) {
  const k = 100n * v.riskFree + beta * (v.marketReturn - v.riskFree);
  const netIncome = (R * v.ebit - debt * debtRate) * (R - v.taxRate);
  const value: Fraction = [debt * 100n * k + netIncome, 100n * k];
  const costs = debt * debtRate * (R - v.taxRate) + netIncome;
  return {
    debt,
    costOfEquity: [k, 100n] as Fraction,
    equityValue: [netIncome, 100n * k] as Fraction,
    enterpriseValue: value,
    weightedAverageCost: [costs * 100n * k, R * value[0]] as Fraction,
  };
}
type Plan = ReturnType<typeof planOf>;

const compare = ([a, b]: Fraction, [c, d]: Fraction) => {
  const difference = a * d - c * b;
  return difference > 0n ? 1 : difference < 0n ? -1 : 0;
};
/** Half away from zero to whole units; every value here is at least zero. */
const rounded = ([n, d]: Fraction) => (n * 2n + d) / (2n * d);
/** A shown value's hundredths, after checking its form. */
function unitsOf(shown: string) {
  expect(shown).toMatch(/^\d+\.\d{2}$/u);
  return BigInt(shown.replace(".", ""));
}
/** The extreme value by `sign`: 1 for the highest, −1 for the lowest. */
const extremeOf = (values: readonly Fraction[], sign: 1 | -1) =>
  values.reduce((top, value) => (compare(value, top) === sign ? value : top));
/** The plans whose value equals `top` exactly. */
const plansAt = (values: readonly Fraction[], top: Fraction) =>
  planNames.filter((_, at) => compare(values[at] as Fraction, top) === 0);

/** One plan's column agrees with its exact values; money fits 24 characters, rates 6. */
function expectPlan(shown: CapitalStructurePlanFigures, exact: Plan, at: string) {
  for (const key of planKeys) expect(unitsOf(shown[key]), `${key} ${at}`).toBe(rounded(exact[key]));
  expect(unitsOf(shown.enterpriseValue), `V = D + S ${at}`).toBe(
    exact.debt + unitsOf(shown.equityValue),
  );
  for (const money of [shown.equityValue, shown.enterpriseValue])
    expect(groupedDecimal(money).length, at).toBeLessThanOrEqual(24);
  for (const rate of [shown.costOfEquity, shown.weightedAverageCost])
    expect(rate.length, at).toBeLessThanOrEqual(6);
}

/** WACC × V = EBIT(1 − T) on the calculation's own exact values, and V as the oracle's. */
function expectIdentity(input: CapitalStructureInput, v: Drawn, plans: Plan[], at: string) {
  const units = capitalStructureUnits(input);
  for (const [index, plan] of plans.entries()) {
    const exact = capitalStructurePlanExact(units, (index + 1) as 1 | 2 | 3);
    const { numerator: wn, denominator: wd } = exact.weightedAverageCost;
    const { numerator: vn, denominator: vd } = exact.enterpriseValue;
    expect(wn * vn * R, `identity ${at}`).toBe(v.ebit * (R - v.taxRate) * wd * vd);
    expect(compare([vn, vd], plan.enterpriseValue), `exact V ${at}`).toBe(0);
  }
}

/** The best plans, the gain over the least-debt plans and the claims, on exact values. */
function decisionOf(plans: Plan[]) {
  const values = plans.map((plan) => plan.enterpriseValue);
  const costs = plans.map((plan) => plan.weightedAverageCost);
  const top = extremeOf(values, 1);
  const best = plansAt(values, top);
  const leastDebt = plans
    .map((plan) => plan.debt)
    .reduce((least, debt) => (debt < least ? debt : least));
  const base = extremeOf(
    plans.filter((plan) => plan.debt === leastDebt).map((plan) => plan.enterpriseValue),
    1,
  );
  const gain: Fraction = [top[0] * base[1] - base[0] * top[1], top[1] * base[1]];
  const claims = {
    best: best.length === 1 ? best[0] : "tie",
    leverage: gain[0] > 0n ? "adds" : "none",
  };
  return { best, lowest: plansAt(costs, extremeOf(costs, -1)), gain, claims };
}

/** The first whole-set rule the drawn input breaks, or undefined. */
const ruleOf = (v: Drawn) =>
  v.marketReturn <= v.riskFree
    ? "market_not_above_risk_free"
    : v.plans.some(({ debt, debtRate }) => debt * debtRate >= v.ebit * R)
      ? "interest_not_below_ebit"
      : undefined;

describe("MA-46 properties", () => {
  const next = seededGenerator(99);
  const cases = Array.from({ length: RUNS }, () => draw(next));
  const seen = new Set<string>();

  it("agrees with the oracle on every random input", () => {
    for (const v of cases) {
      const input = asInput(v);
      const result = calculate(input);
      const at = described(v);
      const rule = ruleOf(v);
      if (rule) {
        expect(result, at).toEqual({ status: "invalid", issues: [{ path: [], code: rule }] });
        seen.add(rule);
        continue;
      }
      if (result.status !== "calculated") throw new Error(at);
      const plans = v.plans.map((plan) => planOf(v, plan));
      for (const [index, name] of planNames.entries())
        expectPlan(result[name], plans[index] as Plan, `${name} ${at}`);
      expectIdentity(input, v, plans, at);
      const decision = decisionOf(plans);
      expect(decision.lowest, `min WACC = max V ${at}`).toEqual(decision.best);
      expect(tiedPlans(input), at).toEqual(decision.best);
      expect(result.claims, at).toEqual(decision.claims);
      expect(unitsOf(result.leverageGain), at).toBe(rounded(decision.gain));
      expect(unitsOf(result.afterTaxEbit), at).toBe(rounded([v.ebit * (R - v.taxRate), R]));
      expect(groupedDecimal(result.leverageGain).length, at).toBeLessThanOrEqual(24);
      seen.add(`${result.claims.best} ${result.claims.leverage}`);
    }
  });

  it("reaches both rules and every best plan but a tie, with and without a gain", () => {
    const pairs = planNames.flatMap((plan) => [`${plan} adds`, `${plan} none`]);
    const rules = ["market_not_above_risk_free", "interest_not_below_ebit"];
    expect([...seen]).toEqual(expect.arrayContaining([...pairs, ...rules]));
  });
});

describe("MA-46 claims on exact values", () => {
  /** A plan's debt and enterprise value `value ÷ below`, in cents. */
  type Basis = readonly [debt: bigint, value: bigint, below?: bigint];
  const basis = ([debt, value, below = 1n]: Basis) => ({
    debt,
    enterpriseValue: { numerator: value, denominator: below },
  });
  const decide = ([plan1, plan2, plan3]: readonly [Basis, Basis, Basis]) =>
    capitalStructureClaims({ plan1: basis(plan1), plan2: basis(plan2), plan3: basis(plan3) });
  const third = 333_333_333n;
  const billion = 1_000_000_000n;

  it.each([
    [
      "three equal values",
      [
        [0n, 5n],
        [1n, 5n],
        [2n, 5n],
      ],
      planNames,
      "tie",
      "none",
    ],
    [
      "two least-debt plans",
      [
        [0n, 5n],
        [0n, 7n],
        [9n, 6n],
      ],
      ["plan2"],
      "plan2",
      "none",
    ],
    [
      "a tie above the base",
      [
        [0n, 1n],
        [5n, 2n],
        [9n, 2n],
      ],
      ["plan2", "plan3"],
      "tie",
      "adds",
    ],
    [
      "the base plan ties",
      [
        [3n, 4n],
        [5n, 4n],
        [7n, 1n],
      ],
      ["plan1", "plan2"],
      "tie",
      "none",
    ],
    [
      "values apart only beyond any display",
      [
        [0n, 1n, 3n],
        [5n, third, billion],
        [9n, 0n],
      ],
      ["plan1"],
      "plan1",
      "none",
    ],
    [
      "the most-debt plan ahead only beyond any display",
      [
        [0n, third, billion],
        [5n, 0n],
        [9n, 1n, 3n],
      ],
      ["plan3"],
      "plan3",
      "adds",
    ],
  ] as const)("%s", (_, bases, bestPlans, best, leverage) => {
    const decision = decide(bases);
    expect(decision.claims).toEqual({ best, leverage });
    expect(decision.bestPlans).toEqual(bestPlans);
  });

  it("the gain is exact: 1 above a tied base, 1 ÷ 3,000,000,000 beyond any display", () => {
    const gainOf = (...bases: [Basis, Basis, Basis]) => {
      const { numerator, denominator } = decide(bases).leverageGain;
      return [numerator, denominator];
    };
    expect(gainOf([0n, 1n], [5n, 2n], [9n, 2n])).toEqual([1n, 1n]);
    expect(gainOf([0n, third, billion], [5n, 0n], [9n, 1n, 3n])).toEqual([1n, 3n * billion]);
  });
});
