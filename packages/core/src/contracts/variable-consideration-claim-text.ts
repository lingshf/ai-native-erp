import type {
  VariableConsiderationClaims,
  VariableConsiderationConstraint,
  VariableConsiderationMethodGap,
} from "./variable-consideration-claims.ts";
import type { VariableConsiderationMethod } from "./variable-consideration-fields.ts";

// FAMA-90 (D1340, S63 rule 31, D1253 ②): the words for each claim value, the method names and
// the teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama90.py, CONSTRAINT, GAP, METHOD_NAME and TEACH) counts them. The page, the demo
// answer and the Copilot instruction take their sentences from here, chosen only by
// `result.claims`. Every amount quoted is non-negative.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface VariableConsiderationClaimFigures {
  readonly constraintAmount: string;
  readonly estimate: string;
  readonly included: string;
  readonly constrained: string;
  readonly transactionPrice: string;
  /** G = |E − M|. */
  readonly gap: string;
}
type Figures = VariableConsiderationClaimFigures;
interface Language {
  readonly method: Record<VariableConsiderationMethod, string>;
  readonly constraint: Record<VariableConsiderationConstraint, (f: Figures) => string>;
  readonly methodGap: Record<VariableConsiderationMethodGap, (f: Figures) => string>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  method: { expectedValue: "期望值法", mostLikely: "最可能发生金额法" },
  constraint: {
    binding: (f) =>
      `估计额 ${f.estimate} 高于限制上限 ${f.constraintAmount}：只把 ${f.included} 计入交易价格，${f.constrained} 暂不计入，交易价格为 ${f.transactionPrice}。`,
    notBinding: (f) =>
      `估计额 ${f.estimate} 不高于限制上限 ${f.constraintAmount}：全部计入交易价格，交易价格为 ${f.transactionPrice}。`,
  },
  methodGap: {
    expectedHigher: (f) => `期望值高于最可能发生金额，两种方法的估计相差 ${f.gap}。`,
    mostLikelyHigher: (f) => `最可能发生金额高于期望值，两种方法的估计相差 ${f.gap}。`,
    equal: () => "期望值与最可能发生金额相等，两种方法的估计相同。",
  },
  teaching: [
    "合同中的奖励、折扣、罚款等使对价金额不确定时，企业按期望值或最可能发生金额估计可变对价。",
    "期望值是各可能结果按概率加权的合计，适用于类似合同较多的情形；最可能发生金额适用于可能结果只有两种的情形。",
    "计入交易价格的可变对价，以极可能不会发生重大转回的金额为限，这一判断由企业作出。",
  ],
};

const en: Language = {
  method: { expectedValue: "expected value", mostLikely: "most likely amount" },
  constraint: {
    binding: (f) =>
      `The estimate ${f.estimate} exceeds the constraint limit ${f.constraintAmount}: only ${f.included} enters the transaction price, ${f.constrained} stays out, and the price is ${f.transactionPrice}.`,
    notBinding: (f) =>
      `The estimate ${f.estimate} is within the constraint limit ${f.constraintAmount}: all of it enters the transaction price, which is ${f.transactionPrice}.`,
  },
  methodGap: {
    expectedHigher: (f) => `The expected value exceeds the most likely amount by ${f.gap}.`,
    mostLikelyHigher: (f) => `The most likely amount exceeds the expected value by ${f.gap}.`,
    equal: () =>
      "The expected value equals the most likely amount, so both methods give the same estimate.",
  },
  teaching: [
    "When bonuses, discounts or penalties make the amount uncertain, variable consideration is estimated by the expected value or the most likely amount.",
    "The expected value weights each outcome by its probability and suits many similar contracts; the most likely amount suits a contract with only two possible outcomes.",
    "Variable consideration enters the transaction price only up to the amount that is highly probable not to reverse significantly; the entity makes that judgement.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const variableConsiderationTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The method's name as the answers quote it. */
export const variableConsiderationMethodName = (
  language: ClaimLanguage,
  method: VariableConsiderationMethod,
) => words[language].method[method];

/** The typed constraint limit (to two places) and the shown result's figures the claims quote. */
export type VariableConsiderationClaimSource = VariableConsiderationClaimFigures;

/** The figures the sentences quote, each decimal passed through `format` (the page groups digits). */
export function variableConsiderationClaimFigures(
  source: VariableConsiderationClaimSource,
  format: (value: string) => string = (value) => value,
): VariableConsiderationClaimFigures {
  return {
    constraintAmount: format(source.constraintAmount),
    estimate: format(source.estimate),
    included: format(source.included),
    constrained: format(source.constrained),
    transactionPrice: format(source.transactionPrice),
    gap: format(source.gap),
  };
}

/** The two claim sentences: whether the limit binds, then which estimate is higher. */
export function variableConsiderationClaimText(
  language: ClaimLanguage,
  claims: VariableConsiderationClaims,
  figures: VariableConsiderationClaimFigures,
): readonly [string, string] {
  const say = words[language];
  return [say.constraint[claims.constraint](figures), say.methodGap[claims.methodGap](figures)];
}
