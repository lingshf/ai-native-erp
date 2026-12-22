import type { PortfolioRiskUnits } from "./portfolio-risk-fields.ts";

// FAMA-83 (D1322 ④, S63 rules 23, 27 and 31): the one place MA-38's claim is decided. The
// calculation (portfolio-risk-calc.ts) calls it once and puts the answer in `result.claims`; the
// page, the demo answer and the Copilot instruction only read it. The claim compares squares of
// whole numbers, never shown values or square roots: σp and σ̄ may both show 19.92% while σp is
// lower (case f). The squares reach 10^18, past 2^53, so all of it is BigInt.

/** 100.00% in hundredths of a percent: shares and percentages are whole 10^-4. */
export const ONE = 10_000n;
/** A correlation of 1 in hundredths. */
export const CORRELATION_ONE = 100n;
/** The variance's scale: a square of hundredths of a percent × 10^10 keeps every term whole. */
export const SQUARE_SCALE = 10n ** 10n;

/** The claim's values. */
export const portfolioRiskClaimValues = {
  diversification: ["noReduction", "belowLowerAsset", "belowWeightedAverage"],
} as const;
export type PortfolioRiskChoice = (typeof portfolioRiskClaimValues)["diversification"][number];

/** What may be said about one result: how much risk the portfolio spreads. */
export interface PortfolioRiskClaims {
  readonly diversification: PortfolioRiskChoice;
}

/** The weighted standard deviations a = w·σA and b = (1 − w)·σB, in 10^-8. */
export interface PortfolioRiskSpread {
  readonly a: bigint;
  readonly b: bigint;
  /** The portfolio variance × 10^10: 100a² + 100b² + 2ρab, never negative. */
  readonly variance: bigint;
}

/** The exact terms both the shown standard deviation and the claim are taken from. */
export function portfolioRiskSpread(units: PortfolioRiskUnits): PortfolioRiskSpread {
  const a = units.weightA * units.stdDevA;
  const b = (ONE - units.weightA) * units.stdDevB;
  const cross = 2n * units.correlation * a * b;
  return { a, b, variance: CORRELATION_ONE * (a * a + b * b) + cross };
}

/**
 * S63 rule 27: MA-38's only claim gate. σp = σ̄ exactly when the variance equals 100(a + b)²;
 * otherwise σp < min(σA, σB) exactly when the variance is below min(σA, σB)² × 10^10.
 */
export function portfolioRiskClaims(units: PortfolioRiskUnits): PortfolioRiskClaims {
  const { a, b, variance } = portfolioRiskSpread(units);
  const lower = units.stdDevA < units.stdDevB ? units.stdDevA : units.stdDevB;
  const sum = a + b;
  if (variance === CORRELATION_ONE * sum * sum) return { diversification: "noReduction" };
  if (variance < lower * lower * SQUARE_SCALE) return { diversification: "belowLowerAsset" };
  return { diversification: "belowWeightedAverage" };
}
