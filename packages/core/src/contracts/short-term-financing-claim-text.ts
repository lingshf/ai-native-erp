import type {
  ShortTermFinancingChoice,
  ShortTermFinancingClaims,
} from "./short-term-financing-claims.ts";
import {
  type ShortTermFinancingField,
  type ShortTermFinancingInput,
  shortTermFinancingFieldText,
  shortTermFinancingFieldWhole,
  shortTermFinancingFields,
} from "./short-term-financing-fields.ts";

// FAMA-81 (D1319 ⑤, S63 rule 31, D1253 ②): the words for each claim value, the method sentence
// and the teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama81.py, METHOD, CHOICE and TEACH) counts them. The page, the demo answer and the
// Copilot instruction take their sentences from here, chosen only by `result.claims`.

export type ClaimLanguage = "zh" | "en";
/** The five inputs and two results the sentences quote, formatted for the language, no "%". */
export type ShortTermFinancingClaimFigures = Readonly<
  Record<ShortTermFinancingField | "forgoCost" | "effectiveLoanRate", string>
>;
type Say = (figures: ShortTermFinancingClaimFigures) => string;
interface Language {
  readonly choice: Record<ShortTermFinancingChoice, Say>;
  readonly method: Say;
  readonly teaching: readonly string[];
}

const zh: Language = {
  choice: {
    borrowToTakeDiscount: (f) =>
      `放弃现金折扣的成本 ${f.forgoCost}% 高于短期借款实际利率 ${f.effectiveLoanRate}%，按本页口径应借入短期借款，在折扣期内付款享受折扣。`,
    forgoDiscount: (f) =>
      `放弃现金折扣的成本 ${f.forgoCost}% 低于短期借款实际利率 ${f.effectiveLoanRate}%，按本页口径应放弃折扣，在信用期末付款。`,
    indifferent: (f) =>
      `放弃现金折扣的成本与短期借款实际利率相等，都是 ${f.forgoCost}%，按本页口径两种做法成本相同。`,
  },
  method: (f) =>
    `放弃现金折扣的成本 = ${f.discountRate}% ÷（1 − ${f.discountRate}%）× 360 ÷（${f.creditDays} − ${f.discountDays}）= ${f.forgoCost}%；短期借款实际利率 = ${f.loanRate}% ÷（1 − ${f.compensatingBalance}%）= ${f.effectiveLoanRate}%。`,
  teaching: [
    "放弃现金折扣，等于为多占用（信用期 − 折扣期）天的货款付出折扣金额的代价，折成年利率就是放弃折扣的成本。",
    "银行要求补偿性余额时，企业只能动用借款的（1 − 补偿性余额比例），实际利率 = 名义利率 ÷（1 − 补偿性余额比例）。",
    "放弃折扣的成本高于借款实际利率时，借款享受折扣；低于时放弃折扣，在信用期末付款。",
  ],
};

const en: Language = {
  choice: {
    borrowToTakeDiscount: (f) =>
      `The ${f.forgoCost}% cost of forgoing the discount is above the ${f.effectiveLoanRate}% effective loan rate, so on this page's basis the company should borrow and pay within the discount period.`,
    forgoDiscount: (f) =>
      `The ${f.forgoCost}% cost of forgoing the discount is below the ${f.effectiveLoanRate}% effective loan rate, so on this page's basis the company should forgo the discount and pay at the end of the credit period.`,
    indifferent: (f) =>
      `The cost of forgoing the discount equals the effective loan rate at ${f.forgoCost}%, so on this page's basis both choices cost the same.`,
  },
  method: (f) =>
    `Cost of forgoing the discount = ${f.discountRate}% ÷ (1 − ${f.discountRate}%) × 360 ÷ (${f.creditDays} − ${f.discountDays}) = ${f.forgoCost}%; effective loan rate = ${f.loanRate}% ÷ (1 − ${f.compensatingBalance}%) = ${f.effectiveLoanRate}%.`,
  teaching: [
    "Forgoing a cash discount means paying the discount to keep the money for the extra days between the discount and credit periods; as a yearly rate this is the cost of forgoing it.",
    "When the bank requires a compensating balance, the company can use only (1 − that ratio) of the loan, so the effective rate is the nominal rate ÷ (1 − the ratio).",
    "If forgoing costs more than the effective loan rate, borrow and take the discount; if less, forgo it and pay at the end of the credit period.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const shortTermFinancingTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The two shown results the sentences quote, as decimal strings. */
export interface ShortTermFinancingClaimSource {
  readonly forgoCost: string;
  readonly effectiveLoanRate: string;
}

/**
 * The figures the sentences quote: the inputs normalised (percentages to two places, days whole)
 * and the two results, each percentage passed through `format` (the page groups digits).
 */
export function shortTermFinancingClaimFigures(
  result: ShortTermFinancingClaimSource,
  input: ShortTermFinancingInput,
  format: (value: string) => string = (value) => value,
): ShortTermFinancingClaimFigures {
  const inputs = shortTermFinancingFields.map((field) => {
    const text = shortTermFinancingFieldText(field, input[field]);
    return [field, shortTermFinancingFieldWhole(field) ? text : format(text)];
  });
  return {
    ...(Object.fromEntries(inputs) as Record<ShortTermFinancingField, string>),
    forgoCost: format(result.forgoCost),
    effectiveLoanRate: format(result.effectiveLoanRate),
  };
}

/** The method sentence, then the financing claim. */
export function shortTermFinancingClaimText(
  language: ClaimLanguage,
  claims: ShortTermFinancingClaims,
  figures: ShortTermFinancingClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.method(figures), table.choice[claims.financing](figures)];
}
