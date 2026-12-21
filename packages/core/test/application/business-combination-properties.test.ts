// FAMA-79 (D1315) AC 1 and 3: over 3,000 seeded random inputs (seed 79) the page's figures equal an
// independent oracle written from the task book's formulas, rounding the two shares half a cent
// away from zero from the exact fractions. On every result the identities hold to the cent
// (GW − BG = C − SF, SF + NCI = V; SB + KR + RE − KA = C, KR ≤ K) and the entry balances,
// debiting the investment at the cost or at SB; the
// other type's figures are null. All four claim cells occur. The rounding is the shared
// `roundedUnits`; nothing calls Math.pow, toFixed or parseFloat.
import { calculateBusinessCombination, type BusinessCombinationInput } from "@erp/core/application";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cellOf, cents, everyCell, figuresOf } from "../support/business-combination.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 3_000;
const R = 10_000n;
const MAX = 99_999_999_999n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
/** x ÷ d (x ≥ 0, d > 0) rounded half away from zero. Written apart from the code under test. */
const halfAway = (x: bigint, d: bigint) => (2n * x + d) / (2n * d);
const positive = (value: bigint) => (value > 0n ? value : 0n);

/** An amount of a random magnitude from `low` to MAX that often lands on either end. */
function amount(next: Next, low: bigint) {
  const roll = next(8n);
  if (roll < 2n) return roll === 0n ? low : MAX;
  const top = 10n ** inRange(next, 0n, 11n);
  return inRange(next, low, top < MAX ? (top > low ? top : low) : MAX);
}

function randomInput(next: Next): BusinessCombinationInput {
  const book = amount(next, 0n);
  const tie = halfAway(book * 8_000n, R);
  return {
    controlType: next(2n) === 0n ? "nonCommon" : "common",
    consideration: twoPlaces(next(4n) === 0n && tie > 0n ? tie : amount(next, 1n)),
    sharePercent: twoPlaces(next(4n) === 0n ? 8_000n : inRange(next, 5_001n, 10_000n)),
    bookNetAssets: twoPlaces(book),
    fairNetAssets: twoPlaces(amount(next, 0n)),
    sharePremium: twoPlaces(next(4n) === 0n ? 0n : amount(next, 0n)),
  };
}

/** The task book's figures (D1315 计算) in cents, the claims included. */
function oracle(input: BusinessCombinationInput) {
  const [price, share, book, fair, premium] = [
    input.consideration,
    input.sharePercent,
    input.bookNetAssets,
    input.fairNetAssets,
    input.sharePremium,
  ].map(cents) as [bigint, bigint, bigint, bigint, bigint];
  if (input.controlType === "nonCommon") {
    const fairShare = halfAway(fair * share, R);
    const figures = [fairShare, positive(price - fairShare), positive(fairShare - price)];
    return {
      figures: [...figures, fair - fairShare],
      consideration: price > fairShare ? "exceeds" : "notExceeds",
    };
  }
  const bookShare = halfAway(book * share, R);
  const difference = price > bookShare ? price - bookShare : bookShare - price;
  const reduced = price > bookShare ? (difference < premium ? difference : premium) : 0n;
  const retained = price > bookShare ? difference - reduced : 0n;
  return {
    figures: [bookShare, difference, reduced, retained, positive(bookShare - price)],
    consideration: price > bookShare ? "exceeds" : "notExceeds",
  };
}

const next = seededGenerator(79);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const nonCommonKeys = ["fairShare", "goodwill", "bargainGain", "nonControllingInterest"] as const;
const commonKeys = [
  "bookShare",
  "difference",
  "premiumReduced",
  "retainedReduced",
  "premiumAdded",
] as const;

describe("FA-39 against an independent oracle (seed 79)", () => {
  it("every figure and claim equals the oracle; the other type's figures are null", () => {
    for (const input of inputs) {
      const want = oracle(input);
      const got = figuresOf(input);
      const label = JSON.stringify(input);
      const [own, other] =
        input.controlType === "common" ? [commonKeys, nonCommonKeys] : [nonCommonKeys, commonKeys];
      expect(
        own.map((key) => got[key]),
        label,
      ).toEqual(want.figures.map(twoPlaces));
      expect(
        other.map((key) => got[key]),
        label,
      ).toEqual(other.map(() => null));
      expect(got.claims, label).toEqual({
        controlType: input.controlType,
        consideration: want.consideration,
      });
    }
  });

  it("the identities hold to the cent and the entry balances", () => {
    for (const input of inputs) {
      const got = figuresOf(input);
      const label = JSON.stringify(input);
      const price = cents(input.consideration);
      const total = (side: string) =>
        got.entries
          .filter((line) => line.side === side)
          .reduce((sum, line) => sum + cents(line.amount), 0n);
      expect(total("debit"), label).toBe(total("credit"));
      expect(got.entries[0]?.amount, label).toBe(got.bookShare ?? input.consideration);
      if (got.controlType === "nonCommon") {
        const fairShare = cents(got.fairShare);
        expect(cents(got.goodwill) - cents(got.bargainGain), label).toBe(price - fairShare);
        expect(fairShare + cents(got.nonControllingInterest), label).toBe(
          cents(input.fairNetAssets),
        );
        continue;
      }
      const reduced = cents(got.premiumReduced);
      const sum = cents(got.bookShare) + reduced + cents(got.retainedReduced);
      expect(sum - cents(got.premiumAdded), label).toBe(price);
      expect(reduced <= cents(input.sharePremium), label).toBe(true);
    }
  });

  it("all four claim cells occur", () => {
    expect([...new Set(inputs.map(cellOf))].sort()).toEqual([...everyCell].sort());
  });

  it("every input passes the field rules and calculates", () => {
    const statuses = new Set(inputs.map((input) => calculateBusinessCombination(input).status));
    expect([...statuses]).toEqual(["calculated"]);
  });
});

describe("FA-39 exact arithmetic", () => {
  it("rounds with the shared roundedUnits; no Math.pow, no toFixed", () => {
    const source = [
      "business-combination-calc.ts",
      "business-combination-claims.ts",
      "business-combination-fields.ts",
    ]
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).toContain("roundedUnits");
    expect(source).not.toMatch(/Math\.pow|toFixed|parseFloat/);
  });
});
