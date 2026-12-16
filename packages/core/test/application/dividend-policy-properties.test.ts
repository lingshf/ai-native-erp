// FAMA-68 (D1265) AC 1 and 3: over 20,000 seeded random inputs (seed 68) the page's result equals
// an independent oracle written from the task book's formulas — E and Dp each rounded once half a
// cent away from zero, Dr = max(0, NI − E), Xr = max(0, E − NI), the rest whole-cent sums — and
// on every result Dr + Rr = NI, Dp + Rp = NI, Rr = min(NI, E), Rr + Xr = E, only Δ is ever
// negative and every figure lies within [−M, M]. The five reachable branches all occur;
// `none residual_higher` never does, and `none equal` always has Dr = Dp = 0. The rounding is
// the shared `roundedUnits`, called exactly twice in the calculation (the suite shares a module
// graph per worker, so the core project cannot vi.mock it; the source and half-cent cases show it).
import { calculateDividendPolicy, type DividendPolicyInput } from "@erp/core/application";
import { ma28Inputs } from "@erp/core/textbook";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { roundedUnits } from "../../src/contracts/exact-decimal.ts";
import { branchOf, everyBranch, figuresOf } from "../support/dividend-policy.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX = 99_999_999_999n;
const BASIS_POINTS = 10_000n;

const cents = (text: string) => BigInt(text.replace(".", ""));
const signed = (units: bigint) =>
  `${units < 0n ? "-" : ""}${twoPlaces(units < 0n ? -units : units)}`;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const max = (a: bigint, b: bigint) => (a > b ? a : b);
const min = (a: bigint, b: bigint) => (a < b ? a : b);

/** A ratio in basis points that often lands on 0, 100% or a common ratio. */
function ratio(next: Next) {
  const common = [0n, BASIS_POINTS, 4_000n, 6_000n];
  const roll = next(8n);
  return roll < 4n ? (common[Number(roll)] ?? 0n) : next(BASIS_POINTS + 1n);
}

/** An amount of a random magnitude, so small and large values both occur. */
function amount(next: Next) {
  const top = 10n ** inRange(next, 0n, 11n);
  return next((top > MAX ? MAX : top) + 1n);
}

function randomInput(next: Next): DividendPolicyInput {
  return {
    netIncome: twoPlaces(amount(next)),
    investmentRequirement: twoPlaces(amount(next)),
    targetEquityRatio: twoPlaces(ratio(next)),
    payoutRatio: twoPlaces(ratio(next)),
  };
}

/** x ÷ 10,000 rounded half up; x is never negative here. Written apart from the code under test. */
const rounded = (x: bigint) => (x + BASIS_POINTS / 2n) / BASIS_POINTS;

/** The task book's chain (D1265 ③) and claims (④). */
function oracle(input: DividendPolicyInput) {
  const [ni, i, e, p] = [
    input.netIncome,
    input.investmentRequirement,
    input.targetEquityRatio,
    input.payoutRatio,
  ].map(cents);
  const need = rounded(i * e);
  const dr = max(0n, ni - need);
  const dp = rounded(ni * p);
  const difference = dr - dp;
  const comparison =
    difference > 0n ? "residual_higher" : difference < 0n ? "fixed_higher" : "equal";
  return {
    status: "calculated",
    equityNeed: signed(need),
    residualDividend: signed(dr),
    residualRetained: signed(ni - dr),
    externalEquity: signed(max(0n, need - ni)),
    fixedDividend: signed(dp),
    fixedRetained: signed(ni - dp),
    difference: signed(difference),
    claims: { residual: ni > need ? "pays" : "none", comparison },
  };
}

const next = seededGenerator(68);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const where = (input: DividendPolicyInput) => `input ${JSON.stringify(input)}`;

describe("MA-28 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    for (const input of inputs) {
      const result = calculateDividendPolicy(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each result: Dr + Rr = NI, Dp + Rp = NI, Rr = min(NI, E), Rr + Xr = E; only Δ may be negative", () => {
    for (const input of inputs) {
      const f = figuresOf(input);
      const ni = cents(input.netIncome);
      const [e, dr, rr, xr, dp, rp, difference] = [
        f.equityNeed,
        f.residualDividend,
        f.residualRetained,
        f.externalEquity,
        f.fixedDividend,
        f.fixedRetained,
        f.difference,
      ].map(cents);
      const facts = [dr + rr === ni, dp + rp === ni, rr === min(ni, e), rr + xr === e];
      expect(facts, where(input)).toEqual([true, true, true, true]);
      expect(
        [e, dr, rr, xr, dp, rp].every((value) => value >= 0n && value <= MAX),
        where(input),
      ).toBe(true);
      expect(difference >= -MAX && difference <= MAX, where(input)).toBe(true);
    }
  });

  it("the five reachable branches occur; none × residual_higher never does", () => {
    const branches = new Set(inputs.map(branchOf));
    expect([...branches].sort()).toEqual([...everyBranch].sort());
  });

  it("none × equal always has Dr = Dp = 0", () => {
    for (const input of inputs.filter((input) => branchOf(input) === "none equal")) {
      const f = figuresOf(input);
      expect([f.residualDividend, f.fixedDividend], where(input)).toEqual(["0.00", "0.00"]);
    }
  });

  it("E and Dp are rounded by the shared roundedUnits, once each, per 10,000", () => {
    const source = readFileSync(
      new URL("../../src/contracts/dividend-policy-calc.ts", import.meta.url),
      "utf8",
    );
    expect(source).toContain('import { fixed, roundedUnits } from "./exact-decimal.ts";');
    expect(source.match(/roundedUnits\(/gu)).toHaveLength(2);
    // 0.01 × 50% and 0.03 × 50% are half a cent: both round away from zero, as roundedUnits does.
    for (const [amount, ratio] of [
      ["0.01", "50.00"],
      ["0.03", "50.00"],
    ] as const) {
      const input = { ...ma28Inputs, investmentRequirement: amount, targetEquityRatio: ratio };
      const half = roundedUnits(cents(amount) * cents(ratio), BASIS_POINTS);
      expect(cents(figuresOf(input).equityNeed), amount).toBe(half);
      const paid = { ...ma28Inputs, netIncome: amount, payoutRatio: ratio };
      expect(cents(figuresOf(paid).fixedDividend), amount).toBe(half);
    }
  });
});
