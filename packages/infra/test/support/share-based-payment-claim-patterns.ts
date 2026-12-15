import type { ShareBasedPaymentClaims } from "@erp/core/application";

// FAMA-58 (D1217, D1219, S63 rule 31): one pattern per claim value, matching its Chinese and
// English sentence by a whole branch phrase (#947: never words the principles also hold), written
// here rather than taken from share-based-payment-claim-text.ts so the tests check the words
// independently. The demo and HTTP tests check each case says its own value's sentence only.
export const claimPatterns = {
  reversal: {
    none: /等待期内各年确认的费用都不为负|No year's expense is negative/u,
    some: /预计可行权人数下降，累计成本低于上年|lower vesting estimates? cut the cumulative cost/u,
  },
  exercise: {
    none: /本页未录入行权|No exercise was entered on this page/u,
    partial:
      /人行权，转出资本公积—其他资本公积 [\d,.]+；其余 [\d,.]+ 不冲回|persons exercised; [\d,.]+ moved out of capital reserve/u,
    full: /人全部行权，资本公积—其他资本公积 [\d,.]+ 全部转出|vested persons exercised; the whole/u,
  },
} as const satisfies {
  [K in keyof ShareBasedPaymentClaims]: Record<ShareBasedPaymentClaims[K], RegExp>;
};

/** Each claim of `claims`: the sentence to say, and every other value's sentence not to. */
export function claimExpectations(claims: ShareBasedPaymentClaims) {
  const keys = Object.keys(claimPatterns) as (keyof ShareBasedPaymentClaims)[];
  const table = (key: keyof ShareBasedPaymentClaims): Record<string, RegExp> => claimPatterns[key];
  return {
    said: keys.map((key) => table(key)[claims[key]] as RegExp),
    unsaid: keys.flatMap((key) =>
      Object.entries(table(key))
        .filter(([value]) => value !== claims[key])
        .map(([, pattern]) => pattern),
    ),
  };
}
