import type { SpecialOrderContext } from "@erp/core/application";
import { type SpecialOrderClaims, specialOrderClaims } from "@erp/core/contracts/special-order";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<SpecialOrderContext["result"], { status: "value" }>;

/**
 * The break-even price as shown, rounded to two places: an approximation, not the threshold (a
 * 1/3 threshold shows 0.33, and 0.33 still loses 0.01). The three bands are against the exact price.
 */
function thresholdClause(language: DemoLanguage, minimumPrice: string) {
  return language === "zh"
    ? `保本单价约为 ${minimumPrice} 元（四舍五入），这个约数不能当作门槛：报价低于精确保本单价则亏损，等于则保本，高于则盈利`
    : `the break-even price is about ${minimumPrice} (rounded), and the rounded figure is not the threshold: a price below the exact break-even price makes a loss, a price equal to it breaks even, and a price above it makes a profit`;
}

/** The decision and why, quoted as the context's own strings ("-3000.00", "221.43"). */
function decisionSentence(
  language: DemoLanguage,
  { decision, incremental, minimumPrice }: Figures,
) {
  const { profit } = incremental;
  const threshold = thresholdClause(language, minimumPrice);
  if (decision === "accept")
    return language === "zh"
      ? `差量利润 ${profit} 元为正，应接受这笔订单；${threshold}。`
      : `The incremental profit is ${profit}, so accept the order; ${threshold}. `;
  if (decision === "indifferent")
    return language === "zh"
      ? `差量利润 ${profit} 元，接受与否利润相同，订单单价正好等于精确保本单价；${threshold}。`
      : `The incremental profit is ${profit}: accepting or not gives the same profit, as the price equals the exact break-even price; ${threshold}. `;
  return language === "zh"
    ? `差量利润 ${profit} 元为负，应拒绝这笔订单；${threshold}。`
    : `The incremental profit is ${profit}, so reject the order; ${threshold}. `;
}

/**
 * The opportunity cost when regular sales are displaced, by its sign (D1158 ④, from
 * `specialOrderClaims` alone); no opportunity cost when the order fits.
 */
function displacedSentence(language: DemoLanguage, figures: Figures) {
  const { displacedUnits: displaced, spareCapacity: spare, incremental } = figures;
  const cost = incremental.opportunityCost;
  const { withinCapacity, zeroOpportunity, negativeOpportunity } = specialOrderClaims(figures);
  if (withinCapacity)
    return language === "zh"
      ? `订单在剩余产能 ${spare} 件之内，不挤占正常销售，没有机会成本。`
      : `The order fits within the spare capacity of ${spare} units, so no regular sales are lost and there is no opportunity cost. `;
  if (zeroOpportunity)
    return language === "zh"
      ? `订单超出剩余产能 ${spare} 件，挤占正常销售 ${displaced} 件，但这些正常销售的边际贡献为 0，机会成本 ${cost} 元，不影响决定。`
      : `The order goes beyond the spare capacity of ${spare} units and displaces ${displaced} regular units, but they earn no contribution margin: the opportunity cost is ${cost} and does not affect the decision. `;
  if (negativeOpportunity)
    return language === "zh"
      ? `订单超出剩余产能 ${spare} 件，挤占正常销售 ${displaced} 件；这些正常销售本身亏损，机会成本 ${cost} 元为负，挤占它们反而减少损失。`
      : `The order goes beyond the spare capacity of ${spare} units and displaces ${displaced} regular units, which were themselves loss-making: the opportunity cost of ${cost} is negative, so displacing them reduces the loss. `;
  return language === "zh"
    ? `订单超出剩余产能 ${spare} 件，挤占正常销售 ${displaced} 件，失去的边际贡献即机会成本 ${cost} 元，是决定的关键。`
    : `The order goes beyond the spare capacity of ${spare} units and displaces ${displaced} regular units; the contribution margin lost, an opportunity cost of ${cost}, decides the case. `;
}

/** Fixed cost is the same in both columns, so it does not affect the decision. */
function fixedCostSentence(language: DemoLanguage, { profit }: Figures) {
  return language === "zh"
    ? `固定成本 ${profit.fixedCost} 元在接受与不接受两栏相同，是无关成本：利润从 ${profit.withoutOrder} 元变为 ${profit.withOrder} 元。`
    : `The fixed cost of ${profit.fixedCost} is the same with or without the order, so it is irrelevant: profit moves from ${profit.withoutOrder} to ${profit.withOrder}. `;
}

/**
 * AUDIT-12 (D1161) MA9-6: the closing sentence, by the order price against the unit variable cost
 * (`specialOrderClaims`); an invalid result keeps the general `above` sentence. The English is the PO's
 * shorter wording, so the widest answer fits D990 (TL-approved deviation).
 */
const closingSentence: Record<
  DemoLanguage,
  Record<SpecialOrderClaims["priceVsVariableCost"], string>
> = {
  zh: {
    above: "订单单价高于单位变动成本并不足以说明应当接受。",
    equal:
      "订单单价等于单位变动成本，每件订单的边际贡献为 0，增量利润只取决于专属固定成本与机会成本。",
    below:
      "订单单价低于单位变动成本，每件订单都减少边际贡献；只有被挤占的正常销售本身亏损（机会成本为负）时，接受才可能有利。",
  },
  en: {
    above: "A price above the unit variable cost alone does not mean the order should be accepted.",
    equal:
      "Price equals unit variable cost: zero contribution; only specific fixed and opportunity costs matter.",
    below:
      "Price below unit variable cost loses contribution; it can pay only at a negative opportunity cost.",
  },
};

/**
 * FAMA-19 (D945): the demo interpretation of the special order, quoting the context's own figures.
 * An invalid result has no figures, so only the general explanation is given.
 */
export function demoSpecialOrder({ result }: Pick<SpecialOrderContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "value"
      ? decisionSentence(language, result) +
        displacedSentence(language, result) +
        fixedCostSentence(language, result)
      : "";
  const price =
    result.status === "value" ? specialOrderClaims(result).priceVsVariableCost : "above";
  const closing = (language: DemoLanguage) => closingSentence[language][price];
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}${closing("zh")}`,
      principles:
        "会计原理：短期决策只看相关成本——接受与不接受之间有差别的收入和成本。订单的变动成本、为订单新增的专属成本，以及因挤占正常销售而失去的边际贡献（机会成本）都是相关成本；在产能内不变的固定成本两种方案相同，是无关成本，不影响决定。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}${closing("en")}`,
      principles:
        "Accounting principles: a short-term decision weighs only relevant costs, those that differ between accepting and rejecting: the order's variable cost, any fixed cost added for it, and the contribution margin lost on displaced regular sales (the opportunity cost). Fixed cost unchanged within capacity is the same either way, so it is irrelevant.",
    },
  };
}
