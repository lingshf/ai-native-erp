import type { MakeOrBuyContext } from "@erp/core/application";
import { makeOrBuyClaims } from "@erp/core/contracts/make-or-buy";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<MakeOrBuyContext["result"], { status: "value" }>;

/**
 * Where the buy saving comes from (`makeOrBuyClaims`, AUDIT-12 D1161 MA10-3): the idle capacity's
 * income `opportunity`, when it covers the whole saving.
 */
function savingSourceSentence(language: DemoLanguage, figures: Figures) {
  const opportunity = figures.make.opportunityCost;
  const source = makeOrBuyClaims(figures).buySavingSource;
  if (source === "exceeds")
    return language === "zh"
      ? `外购省下的成本来自外购后闲置产能的收益（如出租）${opportunity} 元：自制相关成本把它作为机会成本计入，扣除这笔收益后自制并不更贵。`
      : `The saving comes from the income of ${opportunity} the idle capacity earns (such as rent) once the part is bought: it is counted as an opportunity cost of making, and without it making would not cost more. `;
  if (source === "equals")
    return language === "zh"
      ? `外购省下的成本恰好等于外购后闲置产能的收益（如出租）${opportunity} 元：扣除这笔收益后，自制与外购成本相同。`
      : `The saving equals exactly the income of ${opportunity} the idle capacity earns (such as rent) once the part is bought: without it, making and buying would cost the same. `;
  return "";
}

/** The buy case: the saving and, when it holds, that it comes from the idle capacity's income. */
function buySentence(language: DemoLanguage, figures: Figures) {
  const { difference } = figures;
  const source = savingSourceSentence(language, figures);
  return language === "zh"
    ? `差额（外购 − 自制）为 ${difference} 元，外购的相关成本更低，应外购。${source}`
    : `The difference (buy less make) is ${difference}, so buying costs less: buy the part. ${source}`;
}

/** The decision and why, quoted as the context's own strings ("-20500.00", "30000.00"). */
function decisionSentence(language: DemoLanguage, figures: Figures) {
  const { decision, difference, make, buy } = figures;
  if (decision === "buy") return buySentence(language, figures);
  if (decision === "make")
    return language === "zh"
      ? `差额（外购 − 自制）为 ${difference} 元，自制的相关成本 ${make.relevantCost} 元低于外购的 ${buy.purchaseCost} 元，应自制。`
      : `The difference (buy less make) is ${difference}: the relevant cost of making, ${make.relevantCost}, is below the purchase cost of ${buy.purchaseCost}, so make the part. `;
  return language === "zh"
    ? `差额（外购 − 自制）为 ${difference} 元，自制与外购的相关成本都是 ${make.relevantCost} 元，两者无差别。`
    : `The difference (buy less make) is ${difference}: making and buying both cost ${make.relevantCost}, so the two are indifferent. `;
}

/** The maximum price, rounded once; an approximation of the exact relevant cost per unit. */
function maximumPriceSentence(language: DemoLanguage, { maximumPurchasePrice }: Figures) {
  return language === "zh"
    ? `最高可接受外购单价约为 ${maximumPurchasePrice} 元（四舍五入）。`
    : `The highest acceptable purchase price is about ${maximumPurchasePrice} (rounded). `;
}

/**
 * Teaching mode only: what the full unit cost is made of, by `makeOrBuyClaims` alone (D1158 ④).
 * Whatever it is made of, the shown unit amounts are rounded and never decide the case.
 */
function fullCostPrinciple(language: DemoLanguage, figures: Figures) {
  const { allocatedFixedCost: allocated, unitCost } = figures.fullCost;
  const gap = makeOrBuyClaims(figures).fullCostGap;
  if (gap === "allocated")
    return language === "zh"
      ? `本例分摊的共同固定成本 ${allocated} 元两种方案都会发生；完全单位成本 ${unitCost} 元包含它，不能直接与外购单价比较。`
      : ` Here the allocated common fixed cost of ${allocated} occurs either way; the full unit cost of ${unitCost} includes it, so it cannot be compared directly with the purchase price.`;
  if (gap === "opportunityOnly")
    return language === "zh"
      ? `本例没有分摊的共同固定成本；完全单位成本 ${unitCost} 元不含闲置产能的机会成本 ${figures.make.opportunityCost} 元，也不能直接与外购单价比较。`
      : ` Here there is no allocated common fixed cost; the full unit cost of ${unitCost} leaves out the idle capacity's opportunity cost of ${figures.make.opportunityCost}, so it cannot be compared directly with the purchase price either.`;
  return language === "zh"
    ? `本例没有分摊的共同固定成本，闲置产能也没有其他收益，完全成本与自制的相关成本由相同的成本项目构成；但完全单位成本 ${unitCost} 元是舍入后的展示值，决定仍按总额差额 ${figures.difference} 元，不用单价比较。`
    : ` Here there is no allocated common fixed cost and the idle capacity earns nothing else, so the full cost is made of the same costs as the relevant cost of making; but the full unit cost of ${unitCost} is rounded for display, so the decision still follows the total difference of ${figures.difference}, not a comparison of unit prices.`;
}

/**
 * FAMA-21 (D959): the demo interpretation of make or buy, quoting the context's own figures and
 * stating only what they show. An invalid result has no figures: only the general text is given.
 */
export function demoMakeOrBuy({ result }: Pick<MakeOrBuyContext, "result">): Script {
  const value = result.status === "value" ? result : undefined;
  const filled = (language: DemoLanguage) =>
    value ? decisionSentence(language, value) + maximumPriceSentence(language, value) : "";
  const example = (language: DemoLanguage) => (value ? fullCostPrinciple(language, value) : "");
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: `会计原理：自制或外购只比较两种方案之间有差别的成本，即相关成本：自制的变动成本、外购后可避免的专属固定成本，以及外购后闲置产能可获得的收益（机会成本，计入自制一栏）。分摊进来的共同固定成本无论自制还是外购都照样发生，是无关成本。${example("zh")}`,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`.trimEnd(),
      principles: `Accounting principles: make or buy compares only the costs that differ between the two options, the relevant costs: the variable cost of making, the fixed cost avoided by buying, and the income the idle capacity can earn once the part is bought (an opportunity cost, counted with making). Common fixed cost allocated to the part occurs either way, so it is irrelevant.${example("en")}`,
    },
  };
}
