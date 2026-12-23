// FAMA-88 (D1336) AC 1 and 3: over 20,000 seeded random inputs (seed 88: often an end of a range,
// a price at fair value, one year with the leaseback exactly half of fair value, the rent just
// inside or outside a sale's rules, one in ten not a sale) the page's result equals an independent
// oracle written from the task book's formulas in whole cents — the annuity factor as the sum of
// each year's discount factor, L and ROU rounded half away from zero — the figures and both
// claims, or the first whole-set rule broken (`fair_value_below_carrying`, then
// `leaseback_not_positive`, then `leaseback_whole_asset`). On every sale: Dr = Cr, K = G + RT,
// G ≥ 0, RT ≥ 0, 0 ≤ ROU ≤ CA, 0 < M < FV, L < P; every figure is at most 16 characters grouped.
// All ten claim combinations and all three rules occur. Nothing in the calculation rounds by
// floating point: no toFixed, parseFloat, Math or **.
import {
  calculateSaleLeaseback as calculate,
  type SaleLeasebackInput,
} from "@erp/core/contracts/sale-leaseback";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";
import { cents, expectSaleRelations } from "../support/sale-leaseback-sample.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX = 99_999_999_999n;
const SCALE = 10_000n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
/** `numerator ÷ denominator` to the unit, half away from zero (both non-negative here). */
const rounded = (numerator: bigint, denominator: bigint) =>
  (numerator * 2n + denominator) / (2n * denominator);
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const clamp = (value: bigint, low: bigint, high: bigint) =>
  value < low ? low : value > high ? high : value;

/** A value from `low` to `high` that often lands on either end or near the low one. */
function pick(next: Next, low: bigint, high: bigint) {
  const roll = next(20n);
  if (roll < 2n) return roll === 0n ? low : high;
  if (roll >= 11n) return inRange(next, low, high);
  const near = low + 10n ** inRange(next, 1n, 3n);
  return inRange(next, low, near < high ? near : high);
}

/** The annuity factor Σ (1 + r)^−t for t = 1…n as a fraction, built year by year: A ← (1 + A) ÷ (1 + r). */
function annuity(term: bigint, rate: bigint) {
  let [numerator, denominator] = [0n, 1n];
  for (let year = 0n; year < term; year++) {
    numerator = SCALE * (numerator + denominator);
    denominator *= SCALE + rate;
  }
  return [numerator, denominator] as const;
}

/** One year, a whole-ten-thousand L, and fair value twice M: the leaseback exactly half. */
function evenInput(next: Next, rate: bigint): SaleLeasebackInput | undefined {
  const lease = SCALE * pick(next, 1n, 1_000_000n);
  const market = pick(next, 1n, MAX / 2n);
  const price = 2n * market + lease - market;
  const rent = (lease * (SCALE + rate)) / SCALE;
  if (price < 1n || price > MAX || rent > MAX) return undefined;
  const carrying = pick(next, 0n, 2n * market);
  return {
    transfer: "sale",
    carryingAmount: twoPlaces(carrying),
    fairValue: twoPlaces(2n * market),
    price: twoPlaces(price),
    annualRent: twoPlaces(rent),
    term: "1",
    discountRate: twoPlaces(rate),
  };
}

function randomInput(next: Next): SaleLeasebackInput {
  const rate = pick(next, 1n, 9_999n);
  const fair = pick(next, 1n, MAX);
  // One in ten carrying amounts above fair value, for `fair_value_below_carrying`.
  const carrying =
    next(10n) === 0n && fair < MAX ? pick(next, fair + 1n, MAX) : pick(next, 0n, fair);
  const even = next(10n) === 0n ? evenInput(next, rate) : undefined;
  if (even) return even;
  const term = next(4n) === 0n ? 1n : inRange(next, 1n, 30n);
  const roll = next(3n);
  const price = roll === 0n ? fair : roll === 1n ? pick(next, 1n, fair) : pick(next, fair, MAX);
  // Aim the leaseback mostly inside (0, FV), sometimes just outside either end.
  const aim = next(10n);
  const market =
    aim === 0n ? -next(100n) : aim === 1n ? fair + next(100n) : inRange(next, 1n, fair);
  const [numerator, denominator] = annuity(term, rate);
  const lease = market + price - fair;
  const rent = clamp(rounded(clamp(lease, 0n, MAX * 31n) * denominator, numerator), 1n, MAX);
  return {
    transfer: next(10n) === 0n ? "notSale" : "sale",
    carryingAmount: twoPlaces(carrying),
    fairValue: twoPlaces(fair),
    price: twoPlaces(price),
    annualRent: twoPlaces(rent),
    term: String(term),
    discountRate: twoPlaces(rate),
  };
}

/** What the task book says the page shows for one input, from the oracle alone. */
function expected(input: SaleLeasebackInput) {
  const [ca, fv, p, rent, rate] = [
    input.carryingAmount,
    input.fairValue,
    input.price,
    input.annualRent,
    input.discountRate,
  ].map(cents) as [bigint, bigint, bigint, bigint, bigint];
  const rule = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });
  if (fv < ca) return rule("fair_value_below_carrying");
  if (input.transfer === "notSale") {
    const claims = { pricing: "notSale", gainShare: "notSale" };
    return {
      status: "calculated",
      transfer: "notSale",
      financialLiability: twoPlaces(p),
      entryTotal: twoPlaces(p),
      claims,
    };
  }
  const [numerator, denominator] = annuity(BigInt(input.term), rate);
  const l = rounded(rent * numerator, denominator);
  const m = l - (p - fv);
  if (m <= 0n) return rule("leaseback_not_positive");
  if (m >= fv) return rule("leaseback_whole_asset");
  const rou = rounded(ca * m, fv);
  const g = fv - m - (ca - rou);
  const factor = rounded(numerator * SCALE, denominator);
  const compare = <T>(left: bigint, right: bigint, above: T, below: T, equal: T) =>
    left > right ? above : left < right ? below : equal;
  return {
    status: "calculated",
    transfer: "sale",
    annuityFactor: `${factor / SCALE}.${String(factor % SCALE).padStart(4, "0")}`,
    presentValue: twoPlaces(l),
    offMarketAmount: twoPlaces(p > fv ? p - fv : fv - p),
    marketValue: twoPlaces(m),
    rightOfUseAsset: twoPlaces(rou),
    totalGain: twoPlaces(fv - ca),
    recognisedGain: twoPlaces(g),
    retainedGain: twoPlaces(fv - ca - g),
    leaseLiability: twoPlaces(p > fv ? m : l),
    extraFinancing: twoPlaces(p > fv ? p - fv : 0n),
    entryTotal: twoPlaces(p + rou),
    claims: {
      pricing: compare(p, fv, "aboveFair", "belowFair", "atFair"),
      gainShare: compare(2n * m, fv, "mostDeferred", "mostRecognized", "even"),
    },
  };
}

describe("FA-43 properties (seed 88, 20,000 inputs)", () => {
  const next = seededGenerator(88);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);

  it("every input passes the field rules", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).not.toBe("fieldIssues");
  });

  it("every result equals the oracle: the figures and claims, or the first rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(expected(input));
  });

  it("on every sale Dr = Cr, K = G + RT, G ≥ 0, RT ≥ 0, 0 ≤ ROU ≤ CA, 0 < M < FV, L < P", () => {
    for (const [input, result] of results)
      if (result.status === "calculated" && result.transfer === "sale") expectSaleRelations(input);
  });

  it("every figure is at most 16 characters grouped", () => {
    for (const [, result] of results) {
      if (result.status !== "calculated") continue;
      const { status: _, transfer: __, claims: ___, ...figures } = result;
      for (const value of Object.values(figures))
        expect(grouped(value).length, value).toBeLessThanOrEqual(16);
    }
  });

  it("all ten claim combinations and all three whole-set rules occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.pricing}/${result.claims.gainShare}`
          : result.status === "invalid"
            ? result.issues[0]?.code
            : result.status,
      ),
    );
    const combinations = ["aboveFair", "belowFair", "atFair"].flatMap((pricing) =>
      ["mostRecognized", "even", "mostDeferred"].map((share) => `${pricing}/${share}`),
    );
    expect([...seen].sort()).toEqual(
      [
        ...combinations,
        "notSale/notSale",
        "fair_value_below_carrying",
        "leaseback_not_positive",
        "leaseback_whole_asset",
      ].sort(),
    );
  });
});

describe("FA-43 exact arithmetic", () => {
  it("whole cents only: no toFixed, parseFloat, Math or ** (JSDoc aside) in the calculation", () => {
    const source = ["calc", "claims", "claim-text", "fields", "schema"]
      .map((part) => `sale-leaseback-${part}.ts`)
      .concat("sale-leaseback.ts")
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/toFixed|parseFloat|Math\.|(?<!\/)\*\*/u);
  });
});
