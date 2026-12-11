import type { InventoryWriteDownContext } from "@erp/core/application";
import {
  inventoryWriteDownAnswerClaims,
  inventoryWriteDownClaims,
} from "@erp/core/contracts/inventory-write-down";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<InventoryWriteDownContext["result"], { status: "value" }>;

/**
 * The aggregate comparison beside the item-by-item one, quoting the context's own strings.
 * AUDIT-05 (D1152, FA9-1): "only" just when the totals show less than the items require.
 */
function comparisonSentence(language: DemoLanguage, figures: Figures) {
  const { cost, netRealizableValue, requiredAllowance } = figures.totals;
  const shortfall = figures.aggregateShortfall;
  const { aggregateVsItemised } = inventoryWriteDownAnswerClaims(figures);
  const zh = language === "zh";
  const totals = zh
    ? `合计成本 ${cost} 元，合计可变现净值 ${netRealizableValue} 元，`
    : `Total cost is ${cost} and total net realizable value ${netRealizableValue}, so `;
  if (aggregateVsItemised === "equal")
    return zh
      ? `${totals}按总额比较差额 ${shortfall} 元，与逐项比较的应有准备相同。`
      : `${totals}the totals show the same shortfall, ${shortfall}, as the items. `;
  if (aggregateVsItemised === "greater")
    return zh
      ? `${totals}按总额比较差额 ${shortfall} 元，大于逐项应有准备 ${requiredAllowance} 元。`
      : `${totals}the totals show ${shortfall}, more than the ${requiredAllowance} the items require. `;
  return zh
    ? `${totals}按总额比较差额只有 ${shortfall} 元；逐项比较，应有准备 ${requiredAllowance} 元。`
    : `${totals}the totals show a shortfall of only ${shortfall}; item by item, the allowance should be ${requiredAllowance}. `;
}

/**
 * This period's net provision or reversal from the totals; none only when no item is adjusted,
 * since a zero net total can hide a provision and a reversal that each need an entry (D1145 ②).
 * With no item adjusted, no allowance required or held is said apart from one exactly held (D1159).
 */
function adjustmentSentence(language: DemoLanguage, figures: Figures) {
  const { direction, amount } = figures.totals.adjustment;
  const existing = figures.totals.existingAllowance;
  const { noItemAdjusted, netOffset } = inventoryWriteDownClaims(figures);
  if (netOffset)
    return language === "zh"
      ? "各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录。"
      : "Item provisions and reversals offset, so the net total is 0, but each item still needs its entry. ";
  if (noItemAdjusted && inventoryWriteDownAnswerClaims(figures).noWriteDown)
    return language === "zh"
      ? "没有应计提的存货跌价准备，也没有已有准备，本期无需调整。"
      : "No inventory write-down allowance is required and none is held, so nothing is adjusted. ";
  if (noItemAdjusted)
    return language === "zh"
      ? "应有准备与已有准备相等，本期无需调整。"
      : "The required allowance equals the existing one, so nothing is adjusted. ";
  if (direction === "reversal")
    return language === "zh"
      ? `已有准备 ${existing} 元高于应有准备，本期转回 ${amount} 元。`
      : `The existing allowance, ${existing}, is above the required one, so ${amount} is a reversal this period. `;
  return language === "zh"
    ? `已有准备 ${existing} 元，本期净计提 ${amount} 元。`
    : `With ${existing} already held, a net ${amount} is provided this period. `;
}

/**
 * FAMA-22 (D979): the demo interpretation of the write-down to the lower of cost and net
 * realizable value. An invalid result has no figures, so only the general explanation is given.
 */
export function demoInventoryWriteDown({
  result,
}: Pick<InventoryWriteDownContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "value"
      ? comparisonSentence(language, result) + adjustmentSentence(language, result)
      : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}跌价准备逐项计提，一项的跌价不能用另一项的增值抵消。`,
      principles:
        "会计原理：存货期末按成本与可变现净值孰低计量。可变现净值 = 估计售价 − 至完工估计将要发生的成本 − 估计的销售费用和相关税费。准备逐项计提，差额计入“资产减值损失”；以前减记的因素消失时，在原计提金额内转回。美国准则不允许转回。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}The allowance is set item by item: one item's fall in value is never offset by another's gain.`,
      principles:
        "Accounting principles: inventory is measured at the lower of cost and net realizable value, which is the estimated selling price less the costs to complete and to sell. The allowance is set item by item and charged to impairment loss (资产减值损失); when the reasons for an earlier write-down no longer hold, it is reversed, but only within the amount provided before. US GAAP does not allow the reversal.",
    },
  };
}
