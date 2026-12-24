// FAMA-93 (D1348): MA-43's claim words in both languages, shared by the demo answer and HTTP tests.
// An answer or the Copilot instruction says exactly its own claim values' words; neither the
// teaching paragraph nor the method sentence uses any of them.
import type { SafetyStockClaims } from "@erp/core/application";

/** Each claim's values' words, Chinese or English. */
export const claimWords = {
  safetyStock: {
    positive: /时总成本最低：|of safety stock:/u,
    none: /不设保险储备|with no safety stock/u,
  },
  stockout: {
    remaining: /此时仍可能缺货|Shortages are still possible/u,
    none: /概率为 0|with probability 0/u,
  },
};

/** The method sentence: the mean demand and the lowest option's reorder point. */
export const methodPattern =
  /交货期平均需求 [\d,]+\.\d\d，再订货点 [\d,]+\.\d\d；|Mean lead-time demand is [\d,]+\.\d\d and the reorder point [\d,]+\.\d\d;/u;

/** The words `claims` allows and the words it does not. */
export function claimExpectations(claims: SafetyStockClaims) {
  const entries = (["safetyStock", "stockout"] as const).flatMap((claim) =>
    Object.entries(claimWords[claim]).map(([value, pattern]) => ({
      own: claims[claim] === value,
      pattern,
    })),
  );
  return {
    said: entries.filter(({ own }) => own).map(({ pattern }) => pattern),
    unsaid: entries.filter(({ own }) => !own).map(({ pattern }) => pattern),
  };
}
