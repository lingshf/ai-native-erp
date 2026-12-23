// FAMA-89 (D1337) AC 1: over 4,000 seeded random inputs (seed 89, drawn as the PO's recompute
// script draws them: net operating assets log-uniform, net debt up to 1.15 × NOA, revenue 0.01 to
// 126 × NOA, NOPAT up to 1.05 × revenue, interest 0 one time in twenty, otherwise up to 1.05 × net
// debt; this year 80% independent, otherwise the prior year scaled; one year in twenty built with
// RNOA = i, so that zero spreads occur too) the page's result equals an independent oracle written
// from the task book's formulas with exact fractions, or the first whole-set rule broken. On every
// result: the three effects sum exactly to the change in ROE, and RNOA + spread × leverage is
// exactly net profit ÷ equity, each year; shown, both differ by at most 0.01; every figure is
// within the task book's widths (宽度). Every reachable claim pair and all three rules occur.
import {
  calculateManagerialStatementAnalysis as calculate,
  type ManagerialStatementAnalysisInput,
} from "@erp/core/contracts/managerial-statement-analysis";
import { describe, expect, it } from "vitest";
import {
  add,
  compare,
  dupont,
  grouped,
  oracleOf,
  ratiosOf,
  substitutionOf,
  yearsOf,
} from "../support/managerial-statement-analysis.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 4_000;
const MAX = 99_999_999_999n;
const clamp = (value: bigint, low: bigint) => (value < low ? low : value > MAX ? MAX : value);

/** Whole cents from 10^(d − 1) to 10^d − 1 for d of 1 to 11 digits: log-uniform, roughly. */
function logUniform(next: Next) {
  const low = 10n ** next(11n);
  return low + next(9n * low);
}

/** `value` × u for u from 0 to `top` ÷ 100, in steps of 0.01. */
const share = (next: Next, value: bigint, top: bigint) => (value * next(top + 1n)) / 100n;

type Cents = readonly [S: bigint, P: bigint, I: bigint, A: bigint, D: bigint];

function randomYear(next: Next): Cents {
  const A = logUniform(next);
  if (next(20n) === 0n) {
    // RNOA = i exactly: A = q × D and P = q × I.
    const q = 2n + next(9n);
    const D = clamp(A / q, 1n);
    const I = share(next, D, 100n);
    return [clamp(q * I * (1n + next(5n)), 1n), q * I, I, q * D, D];
  }
  const D = clamp(share(next, A, 115n), 1n);
  const S = clamp((A * 10n ** next(5n)) / 100n + next(A + 1n), 1n);
  const P = clamp(share(next, S, 105n), 0n);
  const I = next(20n) === 0n ? 0n : clamp(share(next, D, 105n), 0n);
  return [S, P, I, A, D];
}

function randomInput(next: Next): ManagerialStatementAnalysisInput {
  const prior = randomYear(next);
  const factor = 1n + next(2n);
  const current =
    next(5n) === 0n ? prior.map((value) => clamp(value * factor, 0n)) : randomYear(next);
  const year = (at: "prior" | "current", [S, P, I, A, D]: readonly bigint[]) => ({
    [`${at}Revenue`]: twoPlaces(S ?? 0n),
    [`${at}OperatingProfit`]: twoPlaces(P ?? 0n),
    [`${at}Interest`]: twoPlaces(I ?? 0n),
    [`${at}NetOperatingAssets`]: twoPlaces(A ?? 0n),
    [`${at}NetDebt`]: twoPlaces(D ?? 0n),
  });
  return {
    ...year("prior", prior),
    ...year("current", current),
  } as ManagerialStatementAnalysisInput;
}

/** "-1.50" → -150n: a two-place figure in cents. */
const centsOf = (text: string) => BigInt(text.replace(".", ""));
const size = (value: bigint) => (value < 0n ? -value : value);

describe("MA-41 properties (seed 89, 4,000 inputs)", () => {
  const next = seededGenerator(89);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);
  const calculated = results.flatMap(([input, result]) =>
    result.status === "calculated" ? [[input, result] as const] : [],
  );

  it("every input passes the field rules", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).not.toBe("fieldIssues");
  });

  it("every result equals the oracle: both years, the steps, the effects and the claims, or the rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(oracleOf(input));
  });

  it("exactly: the effects sum to the change in ROE, and R + s × L = N ÷ E each year", () => {
    for (const [input] of calculated) {
      const [prior, current] = yearsOf(input).map(ratiosOf);
      if (!prior || !current) throw new Error("two years expected");
      const { F, effects, total } = substitutionOf(prior, current);
      const [e1, e2, e3] = effects;
      expect(compare(add(add(e1, e2), e3), total), JSON.stringify(input)).toBe(0n);
      for (const year of [prior, current]) {
        const roe = dupont(year.R, year.i, year.L);
        expect(compare(roe, add(year.R, year.c)), JSON.stringify(input)).toBe(0n);
        const [n, e] = [year.N, year.E];
        expect(compare(roe, [n[0] * e[1], n[1] * e[0]]), JSON.stringify(input)).toBe(0n);
      }
      expect(compare(F[3], dupont(current.R, current.i, current.L))).toBe(0n);
    }
  });

  it("shown, the effects' sum and R + contribution differ from the total and ROE by at most 0.01", () => {
    for (const [input, { prior, current, effects }] of calculated) {
      const sum = [effects.operating, effects.interestRate, effects.leverage].map(centsOf);
      const gap = sum.reduce((a, b) => a + b, 0n) - centsOf(effects.total);
      expect(size(gap), JSON.stringify(input)).toBeLessThanOrEqual(1n);
      for (const year of [prior, current]) {
        const shown = centsOf(year.returnOnNetOperatingAssets) + centsOf(year.leverageContribution);
        expect(
          size(shown - centsOf(year.returnOnEquity)),
          JSON.stringify(input),
        ).toBeLessThanOrEqual(1n);
      }
    }
  });

  it("every figure is within the task book's widths, grouped: amounts 15, ratios 12, substitution 13", () => {
    for (const [input, result] of calculated) {
      const what = JSON.stringify(input);
      const { prior, current, steps, effects } = result;
      for (const { equity, netProfit, ...ratios } of [prior, current]) {
        for (const amount of [equity, netProfit])
          expect(grouped(amount).length, what).toBeLessThanOrEqual(15);
        for (const ratio of Object.values(ratios))
          expect(grouped(ratio).length, what).toBeLessThanOrEqual(12);
      }
      for (const value of [...Object.values(steps), ...Object.values(effects)])
        expect(grouped(value).length, what).toBeLessThanOrEqual(13);
    }
  });

  it("every reachable claim pair and all three whole-set rules occur; zero × leverage never", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.spread}/${result.claims.mainDriver}`
          : result.status === "invalid"
            ? result.issues.map(({ code }) => code).join()
            : "fieldIssues",
      ),
    );
    expect(seen.has("zero/leverage")).toBe(false);
    for (const expected of [
      ...["equity_not_positive", "rate_over_hundred", "times_over_hundred"],
      ...["positive/operating", "positive/interestRate", "positive/leverage", "positive/tie"],
      ...["negative/operating", "negative/interestRate", "negative/leverage", "negative/tie"],
      ...["zero/operating", "zero/interestRate", "zero/tie"],
    ])
      expect(seen.has(expected), expected).toBe(true);
  });
});
