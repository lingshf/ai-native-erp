// FAMA-66 (D1261) AC 1 and 3: over 20,000 seeded random inputs (seed 66) the page's result equals
// an independent oracle written from the task book's formulas — D = S − P0, T and R each rounded
// once half a cent away from zero, N and U the remainders, all zero for a non-adjusting event —
// and on every result T + N = D, R + U = N, |T| ≤ |D|, |R| ≤ |N|, T and R take their base's sign
// and every figure lies within [−M, M]. The four reachable branches all occur and the two
// non-adjusting loss branches never do.
import { calculateSubsequentEvents, type SubsequentEventsInput } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  branchOf,
  everyBranch,
  figuresOf,
  unreachableBranches,
} from "../support/subsequent-events.ts";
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

/** One input: a magnitude, then P0, an S that sometimes equals it, and the two rates. */
function randomInput(next: Next): SubsequentEventsInput {
  const top = 10n ** inRange(next, 0n, 11n);
  const bound = top > MAX ? MAX : top;
  const provision = next(bound + 1n);
  const settlement = next(10n) === 0n ? provision : next(bound + 1n);
  return {
    conditionExisted: next(5n) === 0n ? "no" : "yes",
    recognisedProvision: twoPlaces(provision),
    settlement: twoPlaces(settlement),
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

/** The task book's chain (D1261 ③) and claims (④). */
function oracle(input: SubsequentEventsInput) {
  const adjusting = input.conditionExisted === "yes";
  const [p0, s, r, k] = [
    input.recognisedProvision,
    input.settlement,
    input.taxRate,
    input.reserveRate,
  ].map(cents);
  const d = adjusting ? s - p0 : 0n;
  const t = rounded(d * r);
  const n = d - t;
  const rr = rounded(n * k);
  const effect = d > 0n ? "loss_increase" : d < 0n ? "loss_decrease" : "none";
  return {
    status: "calculated",
    lossAdjustment: signed(d),
    taxExpenseReduction: signed(t),
    netProfitReduction: signed(n),
    surplusReserveReduction: signed(rr),
    retainedEarningsReduction: signed(n - rr),
    claims: { classification: adjusting ? "adjusting" : "non_adjusting", effect },
  };
}

const next = seededGenerator(66);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const where = (input: SubsequentEventsInput) => `input ${JSON.stringify(input)}`;

describe("FA-34 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    for (const input of inputs) {
      const result = calculateSubsequentEvents(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each result: T + N = D and R + U = N; T and R never exceed their base, nor change sign", () => {
    for (const input of inputs) {
      const f = figuresOf(input);
      const [d, t, n, r, u] = [
        f.lossAdjustment,
        f.taxExpenseReduction,
        f.netProfitReduction,
        f.surplusReserveReduction,
        f.retainedEarningsReduction,
      ].map(cents);
      const facts = [t + n === d, r + u === n, abs(t) <= abs(d), abs(r) <= abs(n)];
      expect(facts, where(input)).toEqual([true, true, true, true]);
      expect(sign(t) * sign(d) >= 0n && sign(r) * sign(n) >= 0n, where(input)).toBe(true);
      expect(
        [d, t, n, r, u].every((value) => abs(value) <= MAX),
        where(input),
      ).toBe(true);
    }
  });

  it("all four reachable branches occur; the two non-adjusting loss branches never do", () => {
    const branches = new Set(inputs.map(branchOf));
    expect([...branches].sort()).toEqual([...everyBranch].sort());
    for (const branch of unreachableBranches) expect(branches.has(branch)).toBe(false);
  });
});
