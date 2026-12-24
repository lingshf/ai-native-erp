// FAMA-95 (D1353): MA-44's claim words in both languages, shared by the demo answer and HTTP tests.
// An answer or the Copilot instruction says exactly its own claim values' words; neither the
// teaching paragraph nor the method sentence uses any of them.
import type { GradualSupplyClaims } from "@erp/core/application";

/** Each claim's values' words, Chinese or English. */
export const claimWords = {
  cheaper: {
    make: /自制的总成本低于外购|Making costs less in total/u,
    buy: /外购的总成本低于自制|Buying costs less in total/u,
    same: /总成本相同|cost the same in total/u,
  },
  tradeOff: {
    yes: /所以比较两项之和|so the totals are compared/u,
    no: /都不高于另一个|no higher on both/u,
  },
};

/** The method sentence: the making lot and delivery days, then the buying order quantity. */
export const methodPattern =
  /经济批量 [\d,]+\.\d\d，每批送货 [\d,]+\.\d\d 天|lot [\d,]+\.\d\d, delivered over [\d,]+\.\d\d days/u;

/** The words `claims` allows and the words it does not. */
export function claimExpectations(claims: GradualSupplyClaims) {
  const entries = (["cheaper", "tradeOff"] as const).flatMap((claim) =>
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
