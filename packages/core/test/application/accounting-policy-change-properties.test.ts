// FAMA-69 (D1271) AC 1 and 3: over 20,000 seeded random inputs (seed 69) the page's result equals
// an independent oracle written from the task book's formulas — each period's T rounded once half
// a cent away from zero and N the remainder, C = N0 + N1, R rounded once and U = C − R; applied
// prospectively T0, N0, T1, N1 and C null and R = U = 0 — and on every result T + N = A per
// period, |T| ≤ |A| with A's sign, R + U = C, |R| ≤ |C| with C's sign, the periods within [−M, M]
// and C, R and U within [−2M, 2M]. All twelve reachable branches occur, and no other.
import {
  type AccountingPolicyChangeInput,
  calculateAccountingPolicyChange,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch, figuresOf } from "../support/accounting-policy-change.ts";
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

/** A signed difference of a random magnitude, sometimes zero. */
function difference(next: Next) {
  if (next(6n) === 0n) return 0n;
  const top = 10n ** inRange(next, 0n, 11n);
  const size = next((top > MAX ? MAX : top) + 1n);
  return next(2n) === 0n ? -size : size;
}

/** One input: A0, an A1 that sometimes cancels it, A2, the two rates and the practicability. */
function randomInput(next: Next): AccountingPolicyChangeInput {
  const earlier = difference(next);
  const prior = next(6n) === 0n ? -earlier : difference(next);
  return {
    practicable: next(5n) === 0n ? "no" : "yes",
    earlierDifference: signed(earlier),
    priorDifference: signed(prior),
    currentDifference: signed(difference(next)),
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

const direction = (value: bigint) => (value > 0n ? "increase" : value < 0n ? "decrease" : "none");

/** The task book's chain (D1271 ③) and claims (④). */
function oracle(input: AccountingPolicyChangeInput) {
  const practicable = input.practicable === "yes";
  const [a0, a1, a2, r, k] = [
    input.earlierDifference,
    input.priorDifference,
    input.currentDifference,
    input.taxRate,
    input.reserveRate,
  ].map(cents);
  const [t0, t1, t2] = [a0, a1, a2].map((a) => rounded(a * r));
  const [n0, n1, n2] = [a0 - t0, a1 - t1, a2 - t2];
  const c = n0 + n1;
  const reserve = practicable ? rounded(c * k) : 0n;
  const before = (value: bigint) => (practicable ? signed(value) : null);
  return {
    status: "calculated",
    earlierTaxEffect: before(t0),
    priorOpeningAdjustment: before(n0),
    priorTaxEffect: before(t1),
    priorNetProfitAdjustment: before(n1),
    cumulativeEffect: before(c),
    surplusReserveAdjustment: signed(reserve),
    retainedEarningsAdjustment: signed(practicable ? c - reserve : 0n),
    currentTaxEffect: signed(t2),
    currentNetProfitEffect: signed(n2),
    claims: {
      method: practicable ? "retrospective_application" : "prospective_application",
      cumulative: practicable ? direction(c) : "not_determined",
      current: direction(n2),
    },
  };
}

const next = seededGenerator(69);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const where = (input: AccountingPolicyChangeInput) => `input ${JSON.stringify(input)}`;

/** T + N = A, |T| ≤ |A| ≤ M and T never takes the other sign. */
const splits = (a: bigint, t: bigint, n: bigint) =>
  t + n === a && abs(t) <= abs(a) && sign(t) * sign(a) >= 0n && abs(a) <= MAX;

/** The names of the invariants a result breaks; empty when it keeps them all. */
function broken(input: AccountingPolicyChangeInput): string[] {
  const f = figuresOf(input);
  const [a0, a1, a2] = [input.earlierDifference, input.priorDifference, input.currentDifference];
  const [r, u, t2, n2] = [
    f.surplusReserveAdjustment,
    f.retainedEarningsAdjustment,
    f.currentTaxEffect,
    f.currentNetProfitEffect,
  ].map(cents);
  const before = [
    f.earlierTaxEffect,
    f.priorOpeningAdjustment,
    f.priorTaxEffect,
    f.priorNetProfitAdjustment,
    f.cumulativeEffect,
  ];
  const facts: [string, boolean][] = [["T2 + N2 = A2", splits(cents(a2), t2, n2)]];
  if (input.practicable === "no") {
    facts.push(["before this year null", before.every((value) => value === null)]);
    facts.push(["R = U = 0", r === 0n && u === 0n]);
  } else {
    const [t0, n0, t1, n1, c] = before.map((value) => cents(value ?? "not computed"));
    facts.push(["T0 + N0 = A0", splits(cents(a0), t0, n0)]);
    facts.push(["T1 + N1 = A1", splits(cents(a1), t1, n1)]);
    facts.push(["C = N0 + N1", c === n0 + n1], ["R + U = C", r + u === c]);
    facts.push(["R within C", abs(r) <= abs(c) && sign(r) * sign(c) >= 0n]);
    facts.push(["C, U within 2M", abs(c) <= 2n * MAX && abs(u) <= 2n * MAX]);
  }
  return facts.filter(([, holds]) => !holds).map(([name]) => name);
}

describe("FA-36 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    for (const input of inputs) {
      const result = calculateAccountingPolicyChange(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each result: T + N = A per period, C = N0 + N1, R + U = C, all within their caps", () => {
    for (const input of inputs) expect(broken(input), where(input)).toEqual([]);
  });

  it("all twelve reachable branches occur, and none of the four unreachable cells", () => {
    const branches = new Set(inputs.map(branchOf));
    expect([...branches].sort()).toEqual([...everyBranch].sort());
  });
});
