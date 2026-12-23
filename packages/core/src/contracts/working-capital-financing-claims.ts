// FAMA-91 (D1341): MA-42's two claims, decided only here and only on exact cents. The page, the
// demo answer and the Copilot instruction read `result.claims` and never judge again.

/** Every value each claim can take. */
export const workingCapitalFinancingClaimValues = {
  strategy: ["matching", "conservative", "aggressive"],
  peakBorrowing: ["some", "none"],
} as const;
export type WorkingCapitalFinancingStrategy =
  (typeof workingCapitalFinancingClaimValues)["strategy"][number];
export type WorkingCapitalFinancingPeakBorrowing =
  (typeof workingCapitalFinancingClaimValues)["peakBorrowing"][number];

export interface WorkingCapitalFinancingClaims {
  /** The exact trough ratio against 1: (sources − long-term assets) against permanent assets. */
  readonly strategy: WorkingCapitalFinancingStrategy;
  /** Whether the peak needs temporary debt. */
  readonly peakBorrowing: WorkingCapitalFinancingPeakBorrowing;
}

/** What the claims are judged on, all in cents. */
export interface WorkingCapitalFinancingClaimBasis {
  /** Long-term sources left after long-term assets: the ratio's numerator. */
  readonly freeSources: bigint;
  /** The trough's operating current assets: the permanent part. */
  readonly stableCurrentAssets: bigint;
  /** The peak's temporary debt. */
  readonly peakTemporaryDebt: bigint;
}

/** The two claims; comparing the numerator with the denominator compares the ratio with 1. */
export function workingCapitalFinancingClaims(
  basis: WorkingCapitalFinancingClaimBasis,
): WorkingCapitalFinancingClaims {
  const { freeSources, stableCurrentAssets, peakTemporaryDebt } = basis;
  const strategy =
    freeSources === stableCurrentAssets
      ? "matching"
      : freeSources > stableCurrentAssets
        ? "conservative"
        : "aggressive";
  return { strategy, peakBorrowing: peakTemporaryDebt > 0n ? "some" : "none" };
}
