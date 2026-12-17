import {
  type AccountingPolicyChangeInput,
  type AiInterpretContext,
  accountingPolicyChangeContextResult,
  calculateAccountingPolicyChange,
} from "@erp/core/application";
import { fa36AccountingPolicyChange, fa36Contrasts, withFa36 } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-69 (D1271, D990): the `accountingPolicyChange` scope's cases for the demo answer length
// guard and the search's starts: the sample, the valid contrasts a–g (with b2, c2 and c3), d1–d6
// and w1–w4, and b with g's falling year, the one branch (retrospective, no cumulative effect,
// this year's profit falls) no contrast reaches; together they witness all twelve branches. n1–n3
// are field errors, so they reach no model.

/** Claims never allowed in any answer (D1271 三端措辞 · 不说). */
export const NEVER =
  /前期差错|重述|以前年度损益调整|会计估计变更|应交所得税|递延所得税|现金流量|附注|更好|公允价值模式|prior[- ]period error|restat|prior-year P&L|change in (accounting )?estimate|tax payable|deferred tax|cash flow|in the notes|disclos|better|fair value model/iu;

/**
 * What each method's answer never says (三端措辞): a retrospective one that the earlier years are
 * not carried back; a prospective one a cumulative amount or a change to opening retained
 * earnings. The teaching names both methods, so a verdict is matched by its colon.
 */
export const NEVER_FOR = {
  retrospective_application: /不追溯|采用未来适用法：|not carried back|applied prospectively/iu,
  prospective_application:
    /累积影响数（税后）为|累积影响数为 0\.00|年初留存收益调[增减]|The cumulative effect after tax is|The cumulative effect is 0\.00|(raising|lowering) opening retained earnings/iu,
} as const;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function accountingPolicyChangeResult(input: AccountingPolicyChangeInput) {
  const result = calculateAccountingPolicyChange(input);
  if (result.status !== "calculated") throw new Error("FA-36 inputs are calculated");
  return accountingPolicyChangeContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const accountingPolicyChangeContext = (
  input: AccountingPolicyChangeInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "accountingPolicyChange",
    teaching: true,
    language,
    input,
    result: accountingPolicyChangeResult(input),
  }) satisfies AiInterpretContext;

/** b's cancelling years with g's falling year: retrospective, none, decrease. */
const noneThenDecrease = withFa36({
  ...fa36Contrasts.cumulativeNone.inputs,
  currentDifference: fa36Contrasts.currentDecrease.inputs.currentDifference,
});

export const accountingPolicyChangeAnswerCases: readonly AnswerCase[] = [
  { name: "FA-36", context: accountingPolicyChangeContext(fa36AccountingPolicyChange.inputs) },
  ...Object.entries(fa36Contrasts).map(([name, { inputs }]) => ({
    name: `FA-36 ${name}`,
    context: accountingPolicyChangeContext(inputs),
  })),
  { name: "FA-36 b with g's year", context: accountingPolicyChangeContext(noneThenDecrease) },
];
