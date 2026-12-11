import type { BadDebtAllowanceContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<BadDebtAllowanceContext["result"], { status: "value" }>;

/**
 * This period's provision, reversal or none, quoted as the context's own strings ("3405.78").
 * AUDIT-10 (D1159, FA7-2): with no receivables the ratio is notApplicable and, the direction
 * being none, the balance before adjustment is 0.00 too; the answer says why the two are equal.
 */
function adjustmentSentence(language: DemoLanguage, figures: Figures) {
  const { direction, amount } = figures.adjustment;
  const { existingAllowance, allowanceRatio } = figures;
  if (direction === "none" && allowanceRatio.status === "notApplicable")
    return language === "zh"
      ? "没有应收款项，应有余额与调整前余额都是 0.00 元，本期无需调整。"
      : "There are no receivables, so the required balance and the balance before adjustment are both 0.00 and nothing is adjusted. ";
  if (direction === "none")
    return language === "zh"
      ? "应有余额与调整前余额相等，本期无需调整。"
      : "The required balance equals the balance before adjustment, so nothing is adjusted. ";
  if (direction === "reversal")
    return language === "zh"
      ? `调整前余额 ${existingAllowance} 元高于应有余额，本期转回 ${amount} 元。`
      : `The balance before adjustment, ${existingAllowance}, is above the required balance, so ${amount} is reversed. `;
  return language === "zh"
    ? `调整前余额 ${existingAllowance} 元，本期计提 ${amount} 元。`
    : `With ${existingAllowance} before adjustment, ${amount} is provided this period. `;
}

/**
 * The required allowance, the adjustment and the net receivables. AUDIT-05 (D1152, FA7-1): the
 * adjustment's amount is unsigned and may round to 0.00, so the two figures are never compared;
 * the required balance is only named as the balance this period's adjustment reaches.
 */
function figuresSentence(language: DemoLanguage, figures: Figures) {
  const { requiredAllowance, netReceivables } = figures;
  return language === "zh"
    ? `坏账准备应有余额 ${requiredAllowance} 元，是期末应保留的余额；本期把调整前余额调整到这个余额：${adjustmentSentence(language, figures)}应收款项账面价值 ${netReceivables} 元。`
    : `The allowance should stand at ${requiredAllowance}, the balance to hold at the end; this period brings the balance before adjustment to it: ${adjustmentSentence(language, figures)}Net receivables are ${netReceivables}. `;
}

/**
 * The ageing rule. AUDIT-10 (D1159, FA7-4): a single bucket has no rates to compare, so the rule
 * is given only as a general one; two buckets or more, or an invalid result, keep the plain rule.
 */
function ageingSentence(language: DemoLanguage, result: BadDebtAllowanceContext["result"]) {
  const single = result.status === "value" && result.buckets.length === 1;
  if (language === "zh")
    return single
      ? "本例只有一个账龄档，没有不同账龄的比率可比较；一般而言，账龄越长，估计损失率通常越高。"
      : "账龄越长，估计损失率通常越高。";
  return single
    ? "This example has a single ageing bucket, so there are no rates to compare across ages; in general, older receivables usually carry a higher expected loss rate."
    : "Older receivables usually carry a higher expected loss rate.";
}

/**
 * FAMA-18 (D944): the demo interpretation of the allowance by ageing, quoting the context's own
 * figures. An invalid result has no figures, so only the general explanation is given.
 */
export function demoBadDebtAllowance({ result }: Pick<BadDebtAllowanceContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "value" ? figuresSentence(language, result) : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}${ageingSentence("zh", result)}`,
      principles:
        "会计原理：备抵法先估计、后核销。期末按账龄估计坏账准备应有余额，差额计入“信用减值损失”（OpenStax 称 Bad Debt Expense）；以后实际核销时只冲减坏账准备与应收款项，不再影响损益。调整前为借方余额说明核销超过了原有准备，所以要多计提。直接转销法到核销时才确认损失，不符合准则要求。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}${ageingSentence("en", result)}`,
      principles:
        "Accounting principles: the allowance method estimates first and writes off later. At period end the ageing sets the balance the allowance should have, and the difference is charged to Bad Debt Expense (信用减值损失 in the Chinese textbook); a later write-off only reduces the allowance and the receivable, with no effect on profit. A debit balance before adjustment means write-offs exceeded the allowance, so more is provided. The direct write-off method recognises the loss only on write-off and does not comply with GAAP.",
    },
  };
}
