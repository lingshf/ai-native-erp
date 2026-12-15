import type { OptimalCashBalanceClaims } from "@erp/core/application";

// FAMA-61 (D1233 ④, S63 rule 31): one pattern per position, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the principles also hold), written here
// rather than taken from optimal-cash-balance-claim-text.ts so the tests check the words
// independently.
export const claimPatterns = {
  below:
    /现行现金持有量 [\d,.]+ 低于最佳现金持有量|current cash balance [\d,.]+ is below the optimal/u,
  optimal: /现行现金持有量等于最佳现金持有量|current cash balance equals the optimal/u,
  above:
    /现行现金持有量 [\d,.]+ 高于最佳现金持有量|current cash balance [\d,.]+ is above the optimal/u,
} as const satisfies Record<OptimalCashBalanceClaims["position"], RegExp>;

/** The position's sentence to say, and the other two positions' sentences not to. */
export function claimExpectations({ position }: OptimalCashBalanceClaims) {
  const others = Object.entries(claimPatterns).filter(([value]) => value !== position);
  return { said: [claimPatterns[position]], unsaid: others.map(([, pattern]) => pattern) };
}
