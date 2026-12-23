// FAMA-91 (D1341) AC 1: over 4,000 seeded random inputs (seed 91, drawn in the spirit of the PO's
// recompute script: amounts log-uniform; long-term sources aimed at long-term assets plus 0 to 2
// times the permanent current assets, exactly LA + SCA or LA + SCA + VCA one time in ten, or below
// LA one time in twenty; equity sometimes set so the trough ratio is exactly 1) the page's result
// equals an independent oracle, or the first whole-set rule broken. On every result: temporary
// debt − idle funds = total assets − sources at both points, the peak ratio is never above the
// trough's, and every figure is within the task book's widths (宽度). Every reachable claim pair
// and both rules occur; aggressive × none never does.
import {
  calculateWorkingCapitalFinancing as calculate,
  type WorkingCapitalFinancingInput,
} from "@erp/core/contracts/working-capital-financing";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";
import { grouped, oracleOf } from "../support/working-capital-financing.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 4_000;
const MAX = 99_999_999_999n;
const clamp = (value: bigint, low = 0n) => (value < low ? low : value > MAX ? MAX : value);

/** Whole cents from 10^(d − 1) to 10^d − 1 for d of 1 to 11 digits: log-uniform, roughly. */
function logUniform(next: Next) {
  const low = 10n ** next(11n);
  return low + next(9n * low);
}

/** The long-term sources the draw aims at. */
function targetSources(next: Next, LA: bigint, SCA: bigint, VCA: bigint) {
  const pick = next(20n);
  if (pick < 2n) return LA + SCA + VCA;
  if (pick === 2n) return (LA * (50n + next(51n))) / 100n;
  if (pick < 6n) return LA + SCA;
  return LA + (SCA * next(201n)) / 100n;
}

function randomInput(next: Next): WorkingCapitalFinancingInput {
  const LA = next(20n) === 0n ? 0n : logUniform(next);
  const SCA = clamp(logUniform(next), 1n);
  const VCA = next(10n) === 0n ? 0n : logUniform(next);
  const target = targetSources(next, LA, SCA, VCA);
  const LD = clamp((target * next(51n)) / 100n);
  const OCL = clamp((target * next(31n)) / 100n);
  const EQ = clamp(target - LD - OCL);
  const amounts = [LA, SCA, VCA, EQ, LD, OCL].map(twoPlaces);
  const [longTermAssets, stableCurrentAssets, volatileCurrentAssets, equity] = amounts;
  const [, , , , longTermDebt, operatingCurrentLiabilities] = amounts;
  return {
    ...{ longTermAssets, stableCurrentAssets, volatileCurrentAssets, equity },
    ...{ longTermDebt, operatingCurrentLiabilities },
  } as WorkingCapitalFinancingInput;
}

/** "1.50" → 150n: a two-place figure in cents. */
const centsOf = (text: string) => BigInt(text.replace(".", ""));

describe("MA-42 properties (seed 91, 4,000 inputs)", () => {
  const next = seededGenerator(91);
  const results = Array.from({ length: RUNS }, () => {
    const input = randomInput(next);
    return [input, calculate(input)] as const;
  });
  const calculated = results.flatMap(([input, result]) =>
    result.status === "calculated" ? [[input, result] as const] : [],
  );

  it("every result equals the oracle: both points and the claims, or the rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(oracleOf(input));
  });

  it("at both points, temporary debt − idle funds = total assets − long-term sources", () => {
    for (const [input, result] of calculated) {
      const sources = centsOf(result.longTermSources);
      for (const point of [result.trough, result.peak]) {
        const gap = centsOf(point.temporaryDebt) - centsOf(point.idleFunds);
        expect(gap, JSON.stringify(input)).toBe(centsOf(point.totalAssets) - sources);
      }
      expect(centsOf(result.peak.ratio), JSON.stringify(input)).toBeLessThanOrEqual(
        centsOf(result.trough.ratio),
      );
    }
  });

  it("every figure is within the task book's widths, grouped: amounts 16, ratios 6", () => {
    for (const [input, { longTermSources, trough, peak }] of calculated) {
      for (const { ratio, ...amounts } of [trough, peak]) {
        expect(ratio.length, JSON.stringify(input)).toBeLessThanOrEqual(6);
        for (const amount of [longTermSources, ...Object.values(amounts)])
          expect(grouped(amount).length, JSON.stringify(input)).toBeLessThanOrEqual(16);
      }
    }
  });

  it("every reachable claim pair and both whole-set rules occur; aggressive × none never", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.strategy}/${result.claims.peakBorrowing}`
          : result.status === "invalid"
            ? result.issues.map(({ code }) => code).join()
            : "fieldIssues",
      ),
    );
    expect(seen.has("aggressive/none")).toBe(false);
    expect(seen.has("fieldIssues")).toBe(false);
    for (const expected of [
      ...["long_term_assets_not_covered", "ratio_over_hundred"],
      ...["matching/some", "matching/none", "conservative/some", "conservative/none"],
      "aggressive/some",
    ])
      expect(seen.has(expected), expected).toBe(true);
  });
});
