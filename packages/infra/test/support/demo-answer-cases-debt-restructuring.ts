import {
  type AiInterpretContext,
  calculateDebtRestructuring,
  type DebtRestructuringClaims,
  type DebtRestructuringInput,
  debtRestructuringContextResult,
} from "@erp/core/application";
import { fa30Contrasts, fa30DebtRestructuring, fa30Grid } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-59 (D1225, D990): the `debtRestructuring` scope's cases for the demo answer length guard
// and the search's starts: the sample, every valid contrast (a–i, w1, w2) and the 18-cell grid,
// which alone witnesses all 18 method × claim combinations. Cases n1–n5 are field errors and
// never reach a model.

/** Claims never allowed in an answer (D1225 不说 column), in Chinese and English. */
export const NEVER =
  /营业外支出|信用减值损失|冲回坏账准备|冲减信用减值损失|营业外收入|分为资产转让收益|计入资本公积|计入其他收益|按受让资产的公允价值计量|损失等于|所得税|递延|进项税|non-operating|credit impairment|reverses? the allowance|allowance is reversed|asset transfer gain|capital reserve|at the assets' (?:own )?fair value|loss equals|income tax|deferred|input VAT/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function debtRestructuringResult(input: DebtRestructuringInput) {
  const result = calculateDebtRestructuring(input);
  if (result.status !== "calculated") throw new Error("FA-30 inputs are well-formed");
  return debtRestructuringContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const debtRestructuringContext = (
  input: DebtRestructuringInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "debtRestructuring",
    teaching: true,
    language,
    input,
    result: debtRestructuringResult(input),
  }) satisfies AiInterpretContext;

/** A method and its claims as the search's coverage test spells them. */
export const combination = (method: string, { creditor, debtor }: DebtRestructuringClaims) =>
  `${method}+${creditor}+${debtor}`;

export const debtRestructuringAnswerCases: readonly AnswerCase[] = [
  { name: "FA-30", context: debtRestructuringContext(fa30DebtRestructuring.inputs) },
  ...Object.entries(fa30Contrasts).map(([name, { inputs }]) => ({
    name: `FA-30 ${name}`,
    context: debtRestructuringContext(inputs),
  })),
  ...fa30Grid.map(({ inputs }, at) => ({
    name: `FA-30 grid ${at + 1}`,
    context: debtRestructuringContext(inputs),
  })),
];
