// FAMA-97 (D1362): MA-45's claim words in both languages, shared by the demo answer and HTTP tests.
// An answer or the Copilot instruction says exactly its own claim values' words; neither the
// teaching paragraph nor the facts, method and closing sentences use any of them.
import type { UnequalLifeProjectsClaims } from "@erp/core/application";

/** Each claim's values' words, Chinese or English. */
export const claimWords = {
  choice: {
    projectA: /选择项目 A|choose project A/u,
    projectB: /选择项目 B|choose project B/u,
    tie: /按等额年金无法区分|cannot tell them apart/u,
    neither: /两个都不可取|neither project is acceptable/u,
  },
  naive: {
    agrees: /得出的排序与等额年金相同|gives the same ranking/u,
    misleads: /净现值不能直接比较|gives a different ranking/u,
  },
};

/** The method sentence: both annuity factors, then the net present values. */
export const methodPattern =
  /年金现值系数分别为 \d+\.\d{4} 与 \d+\.\d{4}，净现值分别为|Annuity factors \d+\.\d{4} and \d+\.\d{4}; net present values/u;

/** The closing sentence: the common period and the times each project is invested. */
export const closePattern =
  /按共同年限 \d+ 年重复投资（A \d+ 次，B \d+ 次）|Repeated over a common \d+ years \(A × \d+, B × \d+\)/u;

/** The words `claims` allows and the words it does not. */
export function claimExpectations(claims: UnequalLifeProjectsClaims) {
  const entries = (["choice", "naive"] as const).flatMap((claim) =>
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
