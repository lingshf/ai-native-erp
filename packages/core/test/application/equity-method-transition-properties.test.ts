// FAMA-86 (D1331) AC 1 and 3: over 20,000 seeded random inputs (seed 86: often an end of a range,
// the retained share forced equal to the remaining cost or the proceeds to the carrying amount
// sold, a percentage kept just inside or outside 20–50) the page's result equals an independent
// oracle written from the task book's formulas in whole cents (DC, RS, SP, SC, SO and SR rounded
// half away from zero) — the figures and both claims, or the first whole-set rule broken
// (`remaining_still_control`, `remaining_below_influence`, then `excess_loss`). On every
// calculated result: DC + RC = C0, AC = RC + RE + SC + SO, RE = SR + UP, IY = G + SC, BA =
// max(RS − RC, 0), AC ≥ 0 and 20 ≤ p1 ≤ 50; every figure is at most 17 characters grouped. All
// nine claim combinations and all three rules occur. Nothing in the calculation rounds by floating
// point: no toFixed, parseFloat or Math.
import {
  calculateEquityMethodTransition as calculate,
  type EquityMethodTransitionInput,
} from "@erp/core/contracts/equity-method-transition";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX = 99_999_999_999n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const cents = (text: string) => BigInt(text.replace(".", ""));
const signed = (value: bigint) => (value < 0n ? `-${twoPlaces(-value)}` : twoPlaces(value));
/** `numerator ÷ denominator` to the unit, half away from zero. */
function rounded(numerator: bigint, denominator: bigint) {
  const magnitude =
    ((numerator < 0n ? -numerator : numerator) * 2n + denominator) / (2n * denominator);
  return numerator < 0n ? -magnitude : magnitude;
}
/** An amount's share at a percentage in hundredths of a percent, to the cent. */
const share = (amount: bigint, percent: bigint) => rounded(amount * percent, 10_000n);
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** A value from `low` to `high` that often lands on either end or near the low one. */
function pick(next: Next, low: bigint, high: bigint) {
  const roll = next(20n);
  if (roll < 2n) return roll === 0n ? low : high;
  if (roll >= 11n) return inRange(next, low, high);
  const near = low + 10n ** inRange(next, 1n, 3n);
  return inRange(next, low, near < high ? near : high);
}
const pickSigned = (next: Next) => (next(3n) === 0n ? -pick(next, 0n, MAX) : pick(next, 0n, MAX));

/** The fair net assets whose retained share is exactly `cost`, if any. */
function tie(cost: bigint, percent: bigint) {
  const base = (cost * 10_000n) / percent;
  return [base, base + 1n].find((value) => value <= MAX && share(value, percent) === cost);
}

function randomInput(next: Next): EquityMethodTransitionInput {
  const p0 = pick(next, 5_001n, 10_000n);
  const kept = next(10n) === 0n ? pick(next, 0n, 10_000n) : pick(next, 2_000n, 5_000n);
  const pd = p0 - kept >= 1n && p0 - kept <= 9_999n ? p0 - kept : pick(next, 1n, 9_999n);
  const c0 = pick(next, 1n, MAX);
  const p1 = p0 - pd;
  const dc = rounded(c0 * pd, p0);
  const forcedFair = next(10n) === 0n && p1 > 0n ? tie(c0 - dc, p1) : undefined;
  // Profits that leave the carrying amount small, so `excess_loss` and its edge are reached.
  const small = next(8n) === 0n;
  const lossCap = (c0 * 3n) / 2n < MAX ? (c0 * 3n) / 2n : MAX;
  return {
    originalCost: twoPlaces(c0),
    originalPercent: twoPlaces(p0),
    acquisitionFairNetAssets: twoPlaces(forcedFair ?? pick(next, 0n, MAX)),
    disposedPercent: twoPlaces(pd),
    disposalProceeds: twoPlaces(next(10n) === 0n && dc <= MAX ? dc : pick(next, 0n, MAX)),
    priorProfit: signed(small ? -pick(next, 0n, lossCap) : pickSigned(next)),
    priorDividends: twoPlaces(pick(next, 0n, MAX)),
    currentProfit: signed(pickSigned(next)),
    ociChange: signed(pickSigned(next)),
    reserveRate: twoPlaces(pick(next, 0n, 10_000n)),
  };
}

/** What the task book says the page shows for one input, from the oracle alone. */
function expected(input: EquityMethodTransitionInput) {
  const at = (field: keyof EquityMethodTransitionInput) => cents(input[field]);
  const [c0, p0, fv0, pd, p] = [
    at("originalCost"),
    at("originalPercent"),
    at("acquisitionFairNetAssets"),
    at("disposedPercent"),
    at("disposalProceeds"),
  ];
  const [npp, d, npc, oci, r] = [
    at("priorProfit"),
    at("priorDividends"),
    at("currentProfit"),
    at("ociChange"),
    at("reserveRate"),
  ];
  const rule = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });
  const p1 = p0 - pd;
  if (p1 > 5_000n) return rule("remaining_still_control");
  if (p1 < 2_000n) return rule("remaining_below_influence");
  const dc = rounded(c0 * pd, p0);
  const [g, rc, rs] = [p - dc, c0 - dc, share(fv0, p1)];
  const ba = rs > rc ? rs - rc : 0n;
  const [sp, sc, so] = [share(npp - d, p1), share(npc, p1), share(oci, p1)];
  const ac = rc + ba + sp + sc + so;
  if (ac < 0n) return rule("excess_loss");
  const re = ba + sp;
  const sr = share(re, r);
  const direction = <T>(value: bigint, above: T, below: T, none: T) =>
    value > 0n ? above : value < 0n ? below : none;
  return {
    status: "calculated",
    remainingPercent: twoPlaces(p1),
    disposedCarryingAmount: twoPlaces(dc),
    disposalGain: signed(g),
    remainingCost: twoPlaces(rc),
    retainedFairShare: twoPlaces(rs),
    costLessShare: signed(rc - rs),
    costAdjustment: twoPlaces(ba),
    priorShare: signed(sp),
    currentShare: signed(sc),
    ociShare: signed(so),
    adjustedCarryingAmount: twoPlaces(ac),
    retainedEarningsAdjustment: signed(re),
    surplusReserve: signed(sr),
    undistributedProfit: signed(re - sr),
    investmentIncome: signed(g + sc),
    claims: {
      initialDifference: direction(rc - rs, "goodwill", "bargain", "none"),
      disposal: direction(g, "gain", "loss", "none"),
    },
  };
}

describe("FA-42 properties (seed 86, 20,000 inputs)", () => {
  const next = seededGenerator(86);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);
  const calculated = results.flatMap(([input, result]) =>
    result.status === "calculated" ? [[input, result] as const] : [],
  );

  it("every input passes the field rules", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).not.toBe("fieldIssues");
  });

  it("every result equals the oracle: the figures and claims, or the first rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(expected(input));
  });

  it("DC + RC = C0, AC = RC + RE + SC + SO, RE = SR + UP, IY = G + SC, BA = max(RS − RC, 0)", () => {
    for (const [input, result] of calculated) {
      const label = JSON.stringify(input);
      const [dc, rc, rs, ba] = [
        result.disposedCarryingAmount,
        result.remainingCost,
        result.retainedFairShare,
        result.costAdjustment,
      ].map(cents) as [bigint, bigint, bigint, bigint];
      const [sc, so, re, ac] = [
        result.currentShare,
        result.ociShare,
        result.retainedEarningsAdjustment,
        result.adjustedCarryingAmount,
      ].map(cents) as [bigint, bigint, bigint, bigint];
      expect(dc + rc, label).toBe(cents(input.originalCost));
      expect(ac, label).toBe(rc + re + sc + so);
      expect(re, label).toBe(cents(result.surplusReserve) + cents(result.undistributedProfit));
      expect(cents(result.investmentIncome), label).toBe(cents(result.disposalGain) + sc);
      expect(ba, label).toBe(rs - rc > 0n ? rs - rc : 0n);
    }
  });

  it("a legal result keeps AC ≥ 0 and 20 ≤ p1 ≤ 50", () => {
    for (const [input, result] of calculated) {
      const p1 = cents(result.remainingPercent);
      const label = JSON.stringify(input);
      expect(cents(result.adjustedCarryingAmount) >= 0n, label).toBe(true);
      expect(p1 >= 2_000n && p1 <= 5_000n, label).toBe(true);
    }
  });

  it("every figure is at most 17 characters grouped", () => {
    for (const [, { status: _, claims: __, ...figures }] of calculated)
      for (const value of Object.values(figures))
        expect(grouped(value).length, value).toBeLessThanOrEqual(17);
  });

  it("all nine claim combinations and all three whole-set rules occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.initialDifference}/${result.claims.disposal}`
          : result.status === "invalid"
            ? result.issues[0]?.code
            : result.status,
      ),
    );
    const combinations = ["goodwill", "none", "bargain"].flatMap((difference) =>
      ["gain", "none", "loss"].map((disposal) => `${difference}/${disposal}`),
    );
    expect([...seen].sort()).toEqual(
      [
        ...combinations,
        "remaining_still_control",
        "remaining_below_influence",
        "excess_loss",
      ].sort(),
    );
  });
});

describe("FA-42 exact arithmetic", () => {
  it("whole cents only: no toFixed, parseFloat or Math in the calculation", () => {
    const source = [
      "equity-method-transition-calc.ts",
      "equity-method-transition-claims.ts",
      "equity-method-transition-claim-text.ts",
      "equity-method-transition-fields.ts",
    ]
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/toFixed|parseFloat|Math\./);
  });
});
