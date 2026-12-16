import type { FxStatementTranslationClaims } from "@erp/core/application";

// FAMA-63 (D1251, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947: never words the principles also hold), written here
// rather than taken from fx-statement-translation-claim-text.ts so the tests check the words
// independently. `none` names no amount.
export const claimPatterns = {
  gain: /本年外币报表折算差额 [\d,.]+，贷记其他综合收益|translation difference is [\d,.]+, credited to other comprehensive income/u,
  loss: /本年外币报表折算差额 [\d,.]+，借记其他综合收益|translation difference is [\d,.]+, debited to other comprehensive income/u,
  none: /本年外币报表折算差额为 0。|There is no translation difference this year\./u,
} as const;

/** The sentence to say for `claims`, and the other values' sentences not to. */
export function claimExpectations({ differenceSign }: FxStatementTranslationClaims) {
  const said = [claimPatterns[differenceSign]];
  return {
    said,
    unsaid: Object.values(claimPatterns).filter((pattern) => !said.includes(pattern)),
  };
}
