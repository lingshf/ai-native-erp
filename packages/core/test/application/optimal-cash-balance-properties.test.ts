// FAMA-61 (D1233 ③④) AC 1–2: over 20,000 seeded random inputs (seed 61) the page's figures equal
// an independent oracle written from the task book's formulas — C* found by bracketing √(2TF/K)
// between half cents instead of an integer square root — the position follows C0 against C*, and
// at C* the two rounded costs differ by at most 0.01 and the total by at most 0.01 from their sum.
import {
  type OptimalCashBalanceColumn,
  type OptimalCashBalanceInput,
  optimalCashBalanceItems,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { figuresOf } from "../support/optimal-cash-balance.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
type Cents = Record<(typeof optimalCashBalanceItems)[number], bigint>;
const RUNS = 20_000;
const MAX_AMOUNT = 9_999_999_999_999n;
const MAX_COST = 9_999_999_999n;
const WHOLE = 10_000n;

/** n / d rounded half up, n ≥ 0 and d > 0; written apart from exact-decimal.ts. */
const nearest = (n: bigint, d: bigint) => (2n * n + d) / (2n * d);
const signed = (units: bigint) => (units < 0n ? `-${twoPlaces(-units)}` : twoPlaces(units));

/** From low to high: often small, so the rounding cents are reached, sometimes the bounds. */
function inRange(next: Next, low: bigint, high: bigint): bigint {
  const pick = next(10n);
  if (pick === 0n) return low;
  if (pick === 1n) return high;
  const scale = 10n ** (1n + next(BigInt(String(high).length)));
  return low + next((high - low < scale ? high - low : scale) + 1n);
}

const randomInput = (next: Next): OptimalCashBalanceInput => ({
  cashRequirement: twoPlaces(inRange(next, 1n, MAX_AMOUNT)),
  conversionCost: twoPlaces(inRange(next, 1n, MAX_COST)),
  opportunityRate: twoPlaces(inRange(next, 1n, WHOLE)),
  currentBalance: twoPlaces(inRange(next, 1n, MAX_AMOUNT)),
});

/** "12.3" in 0.01 units. */
function hundredths(text: string): bigint {
  const [whole, part = ""] = text.split(".");
  return BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
}

/**
 * C* in cents: the c with c − ½ ≤ √(2tf·10⁴/k) < c + ½, that is (2c − 1)²k ≤ 8tf·10⁴ < (2c + 1)²k,
 * so an exact half cent rounds up. A float estimate, then exact steps to the bracket.
 */
function oracleOptimum(t: bigint, f: bigint, k: bigint): bigint {
  const target = 8n * t * f * WHOLE;
  const fits = (c: bigint) => (2n * c - 1n) ** 2n * k <= target;
  let c = BigInt(Math.round(Math.sqrt((2 * Number(t) * Number(f) * 1e4) / Number(k))));
  while (c > 0n && !fits(c)) c -= 1n;
  while (fits(c + 1n)) c += 1n;
  return c;
}

/** One balance's column by the task book's formulas, in cents (D1233 ③). */
function oracleColumn(t: bigint, f: bigint, k: bigint, c: bigint): Cents {
  return {
    balance: c,
    opportunityCost: nearest(c * k, 2n * WHOLE),
    transactionCost: nearest(t * f, c),
    totalCost: nearest(c * c * k + 2n * WHOLE * t * f, 2n * WHOLE * c),
    conversions: nearest(t * 100n, c),
  };
}

const text = (column: Cents) =>
  Object.fromEntries(optimalCashBalanceItems.map((item) => [item, signed(column[item])]));
const position = (current: bigint, optimum: bigint) =>
  current < optimum ? "below" : current > optimum ? "above" : "optimal";

function oracle(input: OptimalCashBalanceInput) {
  const [t, f, k, c0] = [
    input.cashRequirement,
    input.conversionCost,
    input.opportunityRate,
    input.currentBalance,
  ].map(hundredths) as [bigint, bigint, bigint, bigint];
  const optimum = oracleOptimum(t, f, k);
  const optimal = oracleColumn(t, f, k, optimum);
  const current = oracleColumn(t, f, k, c0);
  return {
    status: "calculated",
    optimal: text(optimal),
    current: text(current),
    delta: signed(current.totalCost - optimal.totalCost),
    claims: { position: position(c0, optimum) },
  };
}

/** |a − b| in cents of two column entries. */
const apart = (column: OptimalCashBalanceColumn, a: keyof Cents, b: keyof Cents) => {
  const gap = hundredths(column[a]) - hundredths(column[b]);
  return gap < 0n ? -gap : gap;
};

const next = seededGenerator(61);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));

describe("MA-26 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures, and the position from C0 against C*", () => {
    inputs.forEach((input, index) => {
      expect(figuresOf(input), `input #${index} ${JSON.stringify(input)}`).toEqual(oracle(input));
    });
  });

  it("each input: at C* the two costs and the total against their sum differ by at most 0.01", () => {
    inputs.forEach((input, index) => {
      const { optimal } = figuresOf(input);
      const at = `input #${index} ${JSON.stringify(input)}`;
      expect(apart(optimal, "opportunityCost", "transactionCost"), at).toBeLessThanOrEqual(1n);
      const parts = hundredths(optimal.opportunityCost) + hundredths(optimal.transactionCost);
      const gap = hundredths(optimal.totalCost) - parts;
      expect(gap * gap, at).toBeLessThanOrEqual(1n);
    });
  });
});
