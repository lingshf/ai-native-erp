import type { CreditPolicyClaims } from "@erp/core/application";

// FAMA-60 (D1232 ③, S63 rule 31): one pattern per decision, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the principles also hold), written here
// rather than taken from credit-policy-claim-text.ts so the tests check the words independently.
export const claimPatterns = {
  adopt:
    /比现行方案多 [\d,.]+，应采用拟改的信用政策|is [\d,.]+ more than the current plan's; adopt the proposed/u,
  indifferent:
    /两个方案的税前损益相等，仅凭本页的计算无法区分|pre-tax profits are equal; this page's calculation alone/u,
  keep: /比现行方案少 [\d,.]+，应维持现行信用政策|is [\d,.]+ less than the current plan's; keep the current/u,
} as const satisfies Record<CreditPolicyClaims["decision"], RegExp>;

/** The decision's sentence to say, and the other two decisions' sentences not to. */
export function claimExpectations({ decision }: CreditPolicyClaims) {
  const others = Object.entries(claimPatterns).filter(([value]) => value !== decision);
  return { said: [claimPatterns[decision]], unsaid: others.map(([, pattern]) => pattern) };
}
