import type { CreditPolicyFigures } from "./credit-policy-calc.ts";
import type { CreditPolicyClaims } from "./credit-policy-claims.ts";

// FAMA-60 (D1232 ③, S63 rule 31): the words for each claim value and the teaching principle, in
// Chinese and English. The page, the demo answer and the Copilot instruction all take their
// sentences from here, chosen only by `result.claims`, so the three surfaces cannot say different
// things. The amount is said without a sign; the words say more or less.

export type ClaimLanguage = "zh" | "en";
/** The difference in pre-tax profit, unsigned and already formatted for the language. */
export interface CreditPolicyClaimFigures {
  readonly amount: string;
}
type Say = (figures: CreditPolicyClaimFigures) => string;
interface Language {
  readonly decision: Record<CreditPolicyClaims["decision"], Say>;
  readonly principle: string;
}

const zh: Language = {
  decision: {
    adopt: (f) => `拟改方案的税前损益比现行方案多 ${f.amount}，应采用拟改的信用政策。`,
    keep: (f) => `拟改方案的税前损益比现行方案少 ${f.amount}，应维持现行信用政策。`,
    indifferent: () => "两个方案的税前损益相等，仅凭本页的计算无法区分。",
  },
  principle:
    "应收账款占用资金的应计利息是机会成本：这笔资金本可按资本成本率取得回报。乘变动成本率，是因为应收账款占用的只是垫付的变动成本。一年按 360 天，日销售额 = 年赊销额 / 360。平均收现期直接输入，教材常按“享受折扣的销售额比例 × 折扣期 + 其余比例 × 信用期”推算。",
};

const en: Language = {
  decision: {
    adopt: (f) =>
      `The proposed plan's pre-tax profit is ${f.amount} more than the current plan's; adopt the proposed credit policy.`,
    keep: (f) =>
      `The proposed plan's pre-tax profit is ${f.amount} less than the current plan's; keep the current credit policy.`,
    indifferent: () =>
      "The two plans' pre-tax profits are equal; this page's calculation alone cannot tell them apart.",
  },
  principle:
    "Interest on receivables is an opportunity cost, on variable cost only, as that is the cash tied up. A year has 360 days. Collection days = discount share × discount period + the rest × credit period.",
};

const words = { zh, en } as const;

/** The teaching principle, the same on every surface. */
export const creditPolicyPrinciple = (language: ClaimLanguage) => words[language].principle;

const unsigned = (amount: string) => (amount.startsWith("-") ? amount.slice(1) : amount);

/** The amount the claim quotes, passed through `format` (the page groups digits). */
export function creditPolicyClaimFigures(
  result: Pick<CreditPolicyFigures, "delta">,
  format: (value: string) => string = (value) => value,
): CreditPolicyClaimFigures {
  return { amount: format(unsigned(result.delta.result)) };
}

/** The decision sentence for `claims`. */
export function creditPolicyClaimText(
  language: ClaimLanguage,
  claims: CreditPolicyClaims,
  figures: CreditPolicyClaimFigures,
): string {
  return words[language].decision[claims.decision](figures);
}
