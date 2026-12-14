import type { CostOfCapitalClaims } from "@erp/core/application";

// FAMA-56 (D1195 ③, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947), written here rather than taken from
// cost-of-capital-claim-text.ts so the tests check the words independently. The demo and HTTP
// tests check that each case says its own value's sentence and no other value's.
export const claimPatterns = {
  debt: {
    absent: /没有债务，WACC 等于股权资本成本|There is no debt: WACC equals/u,
    cheaper: /低于两种方法估计的股权资本成本|is below both estimates/u,
    notCheaper: /不低于至少一种方法估计|is not below at least one estimate/u,
  },
  equityGap: {
    capmHigher: /CAPM 估计 [\d.]+% 高于股利增长模型估计|The CAPM estimate [\d.]+% is above/u,
    ddmHigher: /股利增长模型估计 [\d.]+% 高于 CAPM 估计|model estimate [\d.]+% is above the CAPM/u,
    equal: /两种方法估计的股权资本成本相同，均为|Both methods estimate the cost of equity at/u,
  },
} as const satisfies { [K in keyof CostOfCapitalClaims]: Record<CostOfCapitalClaims[K], RegExp> };

/** Each claim of `claims`: the sentences to say, and every other value's sentence not to say. */
export function claimExpectations(claims: CostOfCapitalClaims) {
  const keys = Object.keys(claimPatterns) as (keyof CostOfCapitalClaims)[];
  const table = (key: keyof CostOfCapitalClaims): Record<string, RegExp> => claimPatterns[key];
  return {
    said: keys.map((key) => table(key)[claims[key]] as RegExp),
    unsaid: keys.flatMap((key) =>
      Object.entries(table(key))
        .filter(([value]) => value !== claims[key])
        .map(([, pattern]) => pattern),
    ),
  };
}
