import type { EconomicValueAddedClaims } from "@erp/core/application";

// FAMA-57 (D1213 ③, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947), written here rather than taken from
// economic-value-added-claim-text.ts so the tests check the words independently. The demo and
// HTTP tests check that each case says its own value's sentence and no other value's.
export const claimPatterns = {
  value: {
    created:
      /超过资本成本 [\d,.]+，创造了价值|exceeds the capital charge [\d,.]+, so value was created/u,
    breakEven:
      /恰好等于资本成本 [\d,.]+，既没有创造也没有损失价值|so value was neither created nor lost/u,
    destroyed:
      /不足以覆盖资本成本 [\d,.]+，损失了价值|does not cover the capital charge [\d,.]+, so value was lost/u,
  },
  profit: {
    profitable: /净利润 [\d,.]+ 为正|Net profit [\d,.]+ is positive/u,
    notProfitable: /净利润 -?[\d,.]+ 不为正|Net profit -?[\d,.]+ is not positive/u,
  },
} as const satisfies {
  [K in keyof EconomicValueAddedClaims]: Record<EconomicValueAddedClaims[K], RegExp>;
};

/** The two combination sentences, each said only in its own combination. */
export const combinationPatterns = {
  profitWithoutValue: /有会计利润但没有创造价值|accounting profit but no value created/u,
  valueWithoutProfit:
    /净利润不为正，但加回利息与研究开发费用调整项|Net profit is not positive, but with interest/u,
} as const;

/** Each claim of `claims` and its combination: the sentences to say, and every other one not to. */
export function claimExpectations(claims: EconomicValueAddedClaims) {
  const keys = Object.keys(claimPatterns) as (keyof EconomicValueAddedClaims)[];
  const table = (key: keyof EconomicValueAddedClaims): Record<string, RegExp> => claimPatterns[key];
  const profitable = claims.profit === "profitable";
  const combined = {
    profitWithoutValue: profitable && claims.value === "destroyed",
    valueWithoutProfit: !profitable && claims.value === "created",
  };
  const combinations = Object.entries(combinationPatterns) as [keyof typeof combined, RegExp][];
  return {
    said: [
      ...keys.map((key) => table(key)[claims[key]] as RegExp),
      ...combinations.filter(([name]) => combined[name]).map(([, pattern]) => pattern),
    ],
    unsaid: [
      ...keys.flatMap((key) =>
        Object.entries(table(key))
          .filter(([value]) => value !== claims[key])
          .map(([, pattern]) => pattern),
      ),
      ...combinations.filter(([name]) => !combined[name]).map(([, pattern]) => pattern),
    ],
  };
}
