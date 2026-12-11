import type { KeepOrDropContext } from "@erp/core/application";
import { keepOrDropClaims } from "@erp/core/contracts/keep-or-drop";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<KeepOrDropContext["result"], { status: "value" }>;

/** The product's book result and what dropping it gives up ("-24437.50", "50562.50"). */
function productSentence(language: DemoLanguage, { product }: Figures) {
  const { operatingProfit, segmentMargin } = product;
  return language === "zh"
    ? `该产品按完全成本算的营业利润为 ${operatingProfit} 元，停产会失去的专属利润为 ${segmentMargin} 元。`
    : `The product's operating profit at full cost is ${operatingProfit}; dropping it gives up a segment margin of ${segmentMargin}. `;
}

/** Keeping a product with a book loss: the loss alone is no reason to drop it (D1158 ④). */
const bookLossSentence = {
  zh: "账面亏损不等于应停产。",
  en: " A book loss does not by itself mean the product should be dropped.",
} as const;

/** The decision and the change on dropping, quoted as the context's own strings. */
function decisionSentence(language: DemoLanguage, figures: Figures) {
  const { decision, change, companyProfit } = figures;
  const { keep, drop } = companyProfit;
  if (decision === "keep") {
    const bookLoss = keepOrDropClaims(figures).operatingLoss ? bookLossSentence[language] : "";
    return language === "zh"
      ? `停产影响为 ${change} 元：停产后公司利润从 ${keep} 元降到 ${drop} 元，应继续生产。${bookLoss}`
      : `The change on dropping is ${change}: company profit would fall from ${keep} to ${drop}, so keep the line.${bookLoss}`;
  }
  if (decision === "drop")
    return language === "zh"
      ? `停产影响为 +${change} 元：停产后公司利润从 ${keep} 元升到 ${drop} 元，应停产。`
      : `The change on dropping is +${change}: company profit would rise from ${keep} to ${drop}, so drop the line.`;
  return language === "zh"
    ? `停产影响为 ${change} 元：继续生产与停产的公司利润都是 ${keep} 元，两者无差别。`
    : `The change on dropping is ${change}: company profit is ${keep} either way, so the two are indifferent.`;
}

/**
 * Teaching mode only: the allocated cost is still incurred after dropping; with none allocated,
 * the operating profit is the segment margin (D1158 ④).
 */
function allocatedPrinciple(language: DemoLanguage, figures: Figures) {
  const { product } = figures;
  if (!keepOrDropClaims(figures).hasAllocatedCost)
    return language === "zh"
      ? `本例没有分摊的共同固定成本，营业利润等于专属利润 ${product.segmentMargin} 元。`
      : ` Here there is no allocated common fixed cost, so the operating profit equals the segment margin of ${product.segmentMargin}.`;
  return language === "zh"
    ? `本例分摊的共同固定成本 ${product.allocatedFixedCost} 元停产后仍发生，转由其余产品承担。`
    : ` Here the allocated common fixed cost of ${product.allocatedFixedCost} is still incurred after dropping and moves to the other products.`;
}

/**
 * FAMA-23 (D980): the demo interpretation of keep or drop, quoting the context's own figures and
 * stating only what they show. An invalid result has no figures: only the general text is given.
 */
export function demoKeepOrDrop({ result }: Pick<KeepOrDropContext, "result">): Script {
  const value = result.status === "value" ? result : undefined;
  const filled = (language: DemoLanguage) =>
    value ? productSentence(language, value) + decisionSentence(language, value) : "";
  const example = (language: DemoLanguage) => (value ? allocatedPrinciple(language, value) : "");
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: `会计原理：是否停产比较停产后失去的专属利润（边际贡献减可避免的专属固定成本）与腾出产能的收益（继续生产的机会成本）。可避免的专属固定成本停产后消失；分摊进来的共同固定成本是不可避免的，停产后照样发生，不影响决定。${example("zh")}`,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`.trimEnd(),
      principles: `Accounting principles: keep or drop compares the segment margin given up (contribution margin less the avoidable fixed cost) with the income the freed capacity can earn (the opportunity cost of keeping). The avoidable fixed cost disappears on dropping; common fixed cost allocated to the product is unavoidable, still incurred after dropping, and does not change the decision.${example("en")}`,
    },
  };
}
