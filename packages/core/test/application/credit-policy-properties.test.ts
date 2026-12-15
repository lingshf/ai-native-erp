// FAMA-60 (D1232) AC 1–2: over 20,000 seeded random inputs (seed 60) the page's figures equal an
// independent exact-fraction oracle written from the task book's formulas, the decision follows
// the sign of the exact Δ, and every column's pre-tax profit and Δ compose exactly from its rows.
import {
  type CreditPolicyColumn,
  type CreditPolicyInput,
  creditPolicyItems,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { figuresOf } from "../support/credit-policy.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const WHOLE = 10_000n;
const MAX_CENTS = 9_999_999_999_999n;

/** n / d rounded half away from zero, d > 0; written apart from exact-decimal.ts. */
function nearest(n: bigint, d: bigint): bigint {
  const magnitude = (2n * (n < 0n ? -n : n) + d) / (2n * d);
  return n < 0n ? -magnitude : magnitude;
}
const signed = (units: bigint): string => (units < 0n ? `-${twoPlaces(-units)}` : twoPlaces(units));

/** From low to high: often small, so the rounding cents are reached, sometimes the bounds. */
function inRange(next: Next, low: bigint, high: bigint): bigint {
  const pick = next(10n);
  if (pick === 0n) return low;
  if (pick === 1n) return high;
  const scale = 10n ** (1n + next(BigInt(String(high).length)));
  return low + next((high - low < scale ? high - low : scale) + 1n);
}

function randomPlan(next: Next) {
  const discountRate = inRange(next, 0n, 1_000n);
  const share = inRange(next, 0n, WHOLE);
  return {
    sales: signed(inRange(next, 1n, MAX_CENTS)),
    collectionDays: String(inRange(next, 1n, 360n)),
    badDebtRate: signed(inRange(next, 0n, WHOLE)),
    discountRate: signed(discountRate),
    discountShare: signed(discountRate === 0n ? 0n : share),
    collectionCost: signed(inRange(next, 0n, MAX_CENTS)),
  };
}
const randomInput = (next: Next): CreditPolicyInput => ({
  variableCostRate: signed(inRange(next, 0n, WHOLE)),
  capitalCostRate: signed(inRange(next, 0n, 5_000n)),
  current: randomPlan(next),
  proposed: randomPlan(next),
});

/** "-12.3" or "30" in 0.01 units. */
function hundredths(text: string): bigint {
  const [whole, part = ""] = text.replace("-", "").split(".");
  const units = BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
  return text.startsWith("-") ? -units : units;
}

type Cents = Record<(typeof creditPolicyItems)[number], bigint>;

/** One plan by the task book's formulas, in cents (D1232 ②). */
function oraclePlan(v: bigint, k: bigint, plan: CreditPolicyInput["current"]): Cents {
  const s = hundredths(plan.sales);
  const days = BigInt(plan.collectionDays);
  const contribution = nearest(s * (WHOLE - v), WHOLE);
  const interest = nearest(s * days * v * k, 360n * WHOLE * WHOLE);
  const badDebts = nearest(s * hundredths(plan.badDebtRate), WHOLE);
  const share = hundredths(plan.discountRate) * hundredths(plan.discountShare);
  const discountCost = nearest(s * share, WHOLE * WHOLE);
  const collectionCost = hundredths(plan.collectionCost);
  const result = contribution - interest - badDebts - discountCost - collectionCost;
  return { contribution, interest, badDebts, discountCost, collectionCost, result };
}

const text = (column: Cents) =>
  Object.fromEntries(creditPolicyItems.map((item) => [item, signed(column[item])]));
const decision = (delta: bigint) => (delta > 0n ? "adopt" : delta < 0n ? "keep" : "indifferent");

function oracle(input: CreditPolicyInput) {
  const [v, k] = [hundredths(input.variableCostRate), hundredths(input.capitalCostRate)];
  const current = oraclePlan(v, k, input.current);
  const proposed = oraclePlan(v, k, input.proposed);
  const delta = Object.fromEntries(
    creditPolicyItems.map((item) => [item, proposed[item] - current[item]]),
  ) as Cents;
  return {
    status: "calculated",
    current: text(current),
    proposed: text(proposed),
    delta: text(delta),
    claims: { decision: decision(delta.result) },
  };
}

/** The pre-tax profit from a column's other five rows: contribution less the four costs. */
function composed(column: CreditPolicyColumn): string {
  const [contribution, ...costs] = creditPolicyItems.slice(0, -1).map((i) => hundredths(column[i]));
  return signed(costs.reduce((sum, cost) => sum - cost, contribution));
}

const next = seededGenerator(60);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));

describe("MA-25 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures, and the decision from the sign of the exact Δ", () => {
    inputs.forEach((input, index) => {
      expect(figuresOf(input), `input #${index} ${JSON.stringify(input)}`).toEqual(oracle(input));
    });
  });

  it("each input: every column's profit, Δ included, composes exactly from its rows", () => {
    inputs.forEach((input, index) => {
      const { current, proposed, delta } = figuresOf(input);
      for (const column of [current, proposed, delta]) {
        expect(composed(column), `input #${index} ${JSON.stringify(input)}`).toBe(column.result);
      }
    });
  });
});
