// FAMA-67 (D1263) AC 1 and 3: over 20,000 seeded random inputs (seed 67) the page's result equals
// an independent oracle written from the task book's formulas — D = C − B, T and R each rounded
// once half a cent away from zero, N and U the remainders, R and U zero for an immaterial error —
// and on every result T + N = D, |T| ≤ |D|, |R| ≤ |N|, T and R take their base's sign, R + U = N
// when material and R = U = 0 when not, and every figure lies within [−M, M]. All six branches
// occur.
import { calculateErrorCorrection, type ErrorCorrectionInput } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch, figuresOf } from "../support/error-correction.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX = 99_999_999_999n;
const BASIS_POINTS = 10_000n;

const abs = (value: bigint) => (value < 0n ? -value : value);
const sign = (value: bigint) => (value < 0n ? -1n : value > 0n ? 1n : 0n);
const cents = (text: string) => BigInt(text.replace(".", ""));
const signed = (units: bigint) => `${units < 0n ? "-" : ""}${twoPlaces(abs(units))}`;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** A rate in basis points that often lands on 0, 100% or a common rate. */
function rate(next: Next) {
  const common = [0n, BASIS_POINTS, 2_500n, 1_000n];
  const roll = next(8n);
  return roll < 4n ? (common[Number(roll)] ?? 0n) : next(BASIS_POINTS + 1n);
}

/** One input: a magnitude, then B, a C that sometimes equals it, and the two rates. */
function randomInput(next: Next): ErrorCorrectionInput {
  const top = 10n ** inRange(next, 0n, 11n);
  const bound = top > MAX ? MAX : top;
  const recorded = next(bound + 1n);
  const correct = next(10n) === 0n ? recorded : next(bound + 1n);
  return {
    material: next(5n) === 0n ? "no" : "yes",
    recordedExpense: twoPlaces(recorded),
    correctExpense: twoPlaces(correct),
    taxRate: twoPlaces(rate(next)),
    reserveRate: twoPlaces(rate(next)),
  };
}

/** x ÷ 10,000 rounded half away from zero, written apart from the code under test. */
function rounded(x: bigint) {
  const whole = abs(x) / BASIS_POINTS;
  const up = (abs(x) % BASIS_POINTS) * 2n >= BASIS_POINTS ? 1n : 0n;
  return sign(x) * (whole + up);
}

/** The task book's chain (D1263 ③) and claims (④). */
function oracle(input: ErrorCorrectionInput) {
  const material = input.material === "yes";
  const [b, c, r, k] = [
    input.recordedExpense,
    input.correctExpense,
    input.taxRate,
    input.reserveRate,
  ].map(cents);
  const d = c - b;
  const t = rounded(d * r);
  const n = d - t;
  const rr = material ? rounded(n * k) : 0n;
  const u = material ? n - rr : 0n;
  const effect = d > 0n ? "profit_overstated" : d < 0n ? "profit_understated" : "none";
  return {
    status: "calculated",
    expenseAdjustment: signed(d),
    taxExpenseReduction: signed(t),
    netProfitReduction: signed(n),
    surplusReserveReduction: signed(rr),
    retainedEarningsReduction: signed(u),
    claims: { method: material ? "retrospective_restatement" : "current_period", effect },
  };
}

const next = seededGenerator(67);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const where = (input: ErrorCorrectionInput) => `input ${JSON.stringify(input)}`;

describe("FA-35 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    for (const input of inputs) {
      const result = calculateErrorCorrection(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each result: T + N = D, R + U = N or both 0; T and R never exceed their base, nor change sign", () => {
    for (const input of inputs) {
      const material = input.material === "yes";
      const f = figuresOf(input);
      const [d, t, n, r, u] = [
        f.expenseAdjustment,
        f.taxExpenseReduction,
        f.netProfitReduction,
        f.surplusReserveReduction,
        f.retainedEarningsReduction,
      ].map(cents);
      const reserved = material ? r + u === n : r === 0n && u === 0n;
      const facts = [t + n === d, reserved, abs(t) <= abs(d), abs(r) <= abs(n)];
      expect(facts, where(input)).toEqual([true, true, true, true]);
      expect(sign(t) * sign(d) >= 0n && sign(r) * sign(n) >= 0n, where(input)).toBe(true);
      expect(
        [d, t, n, r, u].every((value) => abs(value) <= MAX),
        where(input),
      ).toBe(true);
    }
  });

  it("all six branches occur", () => {
    const branches = new Set(inputs.map(branchOf));
    expect([...branches].sort()).toEqual([...everyBranch].sort());
  });
});
