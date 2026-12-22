import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  ONE,
  type PortfolioRiskClaims,
  portfolioRiskClaims,
  portfolioRiskSpread,
  SQUARE_SCALE,
} from "./portfolio-risk-claims.ts";
import type { PortfolioRiskUnits } from "./portfolio-risk-fields.ts";

// FAMA-83 (D1322 ③): MA-38's exact layer. Percentages and shares are whole hundredths of a
// percent (10^-4), the correlation whole hundredths, all BigInt. Every figure is exact and
// rounded once, only when shown, half away from zero, to two places of a percent. The portfolio
// standard deviation is a square root: it is shown from a whole-number square root, never floats.

/** The result table's rows in order, as percentages to two places without "%". */
export const portfolioRiskRows = [
  "weightB",
  "portfolioReturn",
  "portfolioStdDev",
  "weightedStdDev",
] as const;
export type PortfolioRiskRow = (typeof portfolioRiskRows)[number];

/** Every shown figure as a decimal string, and the claim. */
export type PortfolioRiskFigures = { readonly status: "calculated" } & Readonly<
  Record<PortfolioRiskRow, string>
> & { readonly claims: PortfolioRiskClaims };

/** ⌊√n⌋ for n ≥ 0 by Newton's method on whole numbers. */
export function integerSquareRoot(n: bigint): bigint {
  if (n < 2n) return n;
  let root = n;
  let next = (root + 1n) / 2n;
  while (next < root) {
    root = next;
    next = (root + n / root) / 2n;
  }
  return root;
}

/**
 * √(variance ÷ 10^10) rounded half up to whole hundredths of a percent: the n with
 * (2n − 1)² × 10^10 ≤ 4 × variance < (2n + 1)² × 10^10.
 */
const roundedRoot = (variance: bigint) =>
  (integerSquareRoot((4n * variance) / SQUARE_SCALE) + 1n) / 2n;

/** MA-38's shown figures and claim from a valid input. */
export function portfolioRiskFigures(units: PortfolioRiskUnits): PortfolioRiskFigures {
  const weightB = ONE - units.weightA;
  const { a, b, variance } = portfolioRiskSpread(units);
  const expected = units.weightA * units.returnA + weightB * units.returnB;
  return {
    status: "calculated",
    weightB: fixed(weightB, 2),
    portfolioReturn: fixed(roundedUnits(expected, ONE), 2),
    portfolioStdDev: fixed(roundedRoot(variance), 2),
    weightedStdDev: fixed(roundedUnits(a + b, ONE), 2),
    claims: portfolioRiskClaims(units),
  };
}
