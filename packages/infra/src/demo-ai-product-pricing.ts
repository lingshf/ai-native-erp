import {
  type ProductPricingContext,
  productPricingClaimFigures,
  productPricingClaimText,
  productPricingFieldText,
  productPricingTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<ProductPricingContext, "input" | "result">;
type Input = ProductPricingContext["input"];
type Field = keyof Input;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** A typed amount or the units produced (field rules passed), normalised and grouped. */
const amount = (input: Input, field: Field) =>
  demoAmount(productPricingFieldText(field, input[field]));
/** A typed rate normalised to two places, not grouped (at most 1000.00). */
const rate = (input: Input, field: Field) => productPricingFieldText(field, input[field]);

interface Words {
  /** Step 1: the nine inputs. */
  readonly facts: (i: Input) => string;
  readonly separator: string;
}

/** Step 1 of the answer (D1310 演示回答); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i) =>
      `单位直接材料 ${amount(i, "directMaterials")}、直接人工 ${amount(i, "directLabour")}、变动制造费用 ${amount(i, "variableOverhead")}，固定制造费用 ${amount(i, "fixedOverhead")}，产量 ${amount(i, "quantity")} 件；完全成本加成率 ${rate(i, "fullCostMarkup")}%，变动成本加成率 ${rate(i, "variableCostMarkup")}%；目标价格 ${amount(i, "targetPrice")}，目标利润率 ${rate(i, "targetMargin")}%。`,
    separator: "",
  },
  en: {
    facts: (i) =>
      `Unit direct materials ${amount(i, "directMaterials")}, direct labour ${amount(i, "directLabour")}, variable overhead ${amount(i, "variableOverhead")}; fixed overhead ${amount(i, "fixedOverhead")} for ${amount(i, "quantity")} units; full-cost markup ${rate(i, "fullCostMarkup")}%, variable-cost markup ${rate(i, "variableCostMarkup")}%; target price ${amount(i, "targetPrice")}, target margin ${rate(i, "targetMargin")}%.`,
    separator: " ",
  },
};

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${productPricingTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${productPricingTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the two claims, then the detail sentence. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const targetPrice = productPricingFieldText("targetPrice", input.targetPrice);
  const figures = productPricingClaimFigures(result, targetPrice, demoAmount);
  const claims = productPricingClaimText(language, result.claims, figures);
  return [say.facts(input), ...claims].join(say.separator);
}

/**
 * FAMA-76 (D1310): the demo interpretation of MA-33, quoting only the context's own figures.
 * The claims and the detail sentence are those product-pricing-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoProductPricing(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
