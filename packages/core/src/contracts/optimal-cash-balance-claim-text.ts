import type { OptimalCashBalanceFigures } from "./optimal-cash-balance-calc.ts";
import type { OptimalCashBalanceClaims } from "./optimal-cash-balance-claims.ts";

// FAMA-61 (D1233 ④, S63 rule 31): the words for each claim value, the Δ sentence and the
// teaching principle, in Chinese and English. The page, the demo answer and the Copilot
// instruction all take their sentences from here, chosen only by `result.claims`, so the three
// surfaces cannot say different things. Δ is said with its sign and no direction words: it can be
// 0 while the balances differ, and nothing proves it is never negative.

export type ClaimLanguage = "zh" | "en";
/** The amounts the claim quotes, already formatted for the language. */
export interface OptimalCashBalanceClaimFigures {
  readonly current: string;
  readonly optimum: string;
  readonly delta: string;
}
type Say = (figures: OptimalCashBalanceClaimFigures) => string;
interface Language {
  readonly position: Record<OptimalCashBalanceClaims["position"], Say>;
  readonly delta: Say;
  readonly principle: string;
}

const zh: Language = {
  position: {
    below: (f) => `现行现金持有量 ${f.current} 低于最佳现金持有量 ${f.optimum}。`,
    optimal: (f) => `现行现金持有量等于最佳现金持有量 ${f.optimum}。`,
    above: (f) => `现行现金持有量 ${f.current} 高于最佳现金持有量 ${f.optimum}。`,
  },
  delta: (f) => `按现行持有量计算的总成本减去最佳持有量的总成本为 ${f.delta}。`,
  principle:
    "机会成本按平均持有量 C/2 计算，交易成本按一年的转换次数 T/C 计算。未舍入的理论最优点 √(2TF/K) 处两项相等，总成本最低；本页的最佳现金持有量是该点舍入到分的值，两项舍入后可差 0.01，也不承诺它的总成本在所有以分计的持有量中最低。本页假定全年现金需求均匀发生、不允许短缺、每次转换的费用固定。",
};

const en: Language = {
  position: {
    below: (f) =>
      `The current cash balance ${f.current} is below the optimal cash balance ${f.optimum}.`,
    optimal: (f) => `The current cash balance equals the optimal cash balance ${f.optimum}.`,
    above: (f) =>
      `The current cash balance ${f.current} is above the optimal cash balance ${f.optimum}.`,
  },
  delta: (f) =>
    `Total cost at the current balance less total cost at the optimal balance is ${f.delta}.`,
  principle:
    "Opportunity cost is on the average C/2, transaction cost on T/C conversions. At the unrounded √(2TF/K) they are equal and the total lowest; C* rounds it to the cent, so they may differ by 0.01, and its total is not guaranteed to be the lowest of all cent balances. Cash use is even, shortages are not allowed and each conversion costs a fixed fee.",
};

const words = { zh, en } as const;

/** The teaching principle, the same on every surface. */
export const optimalCashBalancePrinciple = (language: ClaimLanguage) => words[language].principle;

/** The amounts the claim quotes, each passed through `format` (the page groups digits). */
export function optimalCashBalanceClaimFigures(
  result: Pick<OptimalCashBalanceFigures, "optimal" | "current" | "delta">,
  format: (value: string) => string = (value) => value,
): OptimalCashBalanceClaimFigures {
  return {
    current: format(result.current.balance),
    optimum: format(result.optimal.balance),
    delta: format(result.delta),
  };
}

/** The position sentence for `claims`, then the Δ sentence. */
export function optimalCashBalanceClaimText(
  language: ClaimLanguage,
  claims: OptimalCashBalanceClaims,
  figures: OptimalCashBalanceClaimFigures,
): string {
  const say = words[language];
  const separator = language === "zh" ? "" : " ";
  return `${say.position[claims.position](figures)}${separator}${say.delta(figures)}`;
}
