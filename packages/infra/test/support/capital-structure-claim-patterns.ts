// FAMA-99 (D1365): MA-46's claim words in both languages, shared by the demo answer and HTTP tests.
// An answer or the Copilot instruction says exactly its own claim values' words; neither the
// teaching paragraph nor the facts, method and closing sentences use any of them.
import type { CapitalStructureClaims } from "@erp/core/application";

/** Each claim's values' words, Chinese or English. */
export const claimWords = {
  best: {
    plan1: /两种方法都选方案一|both methods choose plan 1/u,
    plan2: /两种方法都选方案二|both methods choose plan 2/u,
    plan3: /两种方法都选方案三|both methods choose plan 3/u,
    tie: /两种方法都无法区分|neither method can tell them apart/u,
  },
  leverage: {
    adds: /举债提高了企业价值|borrowing adds value/u,
    none: /增加债务没有提高企业价值|more debt adds no value/u,
  },
};

/** The method sentence: the three enterprise values, then the weighted average costs. */
export const methodPattern =
  /企业价值分别为 [\d,.]+、[\d,.]+ 与 [\d,.]+，加权平均资本成本分别为|Enterprise values are [\d,.]+, [\d,.]+ and [\d,.]+; weighted average costs of capital are/u;

/** The closing sentence: the after-tax EBIT that ties the two methods together. */
export const closePattern =
  /税后息税前利润 [\d,.]+ 除以企业价值|the after-tax EBIT, [\d,.]+, over enterprise value/u;

/** The words `claims` allows and the words it does not. */
export function claimExpectations(claims: CapitalStructureClaims) {
  const entries = (["best", "leverage"] as const).flatMap((claim) =>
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
