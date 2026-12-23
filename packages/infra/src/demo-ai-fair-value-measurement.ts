import {
  type FairValueMeasurementContext,
  type FairValueMeasurementInput,
  fairValueMeasurementClaimFigures,
  fairValueMeasurementClaimText,
  fairValueMeasurementFieldText,
  fairValueMeasurementTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<FairValueMeasurementContext, "input" | "result">;
type Market = "A" | "B";

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** One market's three amounts, to the cent and grouped. */
function marketAmounts(input: FairValueMeasurementInput, market: Market) {
  const amount = (field: `${"price" | "transactionCost" | "transportCost"}${Market}`) =>
    demoAmount(fairValueMeasurementFieldText(field, input[field]));
  return {
    price: amount(`price${market}`),
    transaction: amount(`transactionCost${market}`),
    transport: amount(`transportCost${market}`),
  };
}

const principalMarketWords: Record<DemoLanguage, Record<string, string>> = {
  zh: { none: "无", A: "市场 A", B: "市场 B" },
  en: { none: "none", A: "market A", B: "market B" },
};

/** Step 1 of the answer (D1321 演示回答): the six amounts and the principal market. */
const facts: Record<DemoLanguage, (input: FairValueMeasurementInput) => string> = {
  zh: (input) => {
    const [a, b] = [marketAmounts(input, "A"), marketAmounts(input, "B")];
    const pm = principalMarketWords.zh[input.principalMarket];
    return `市场 A：价格 ${a.price}，交易费用 ${a.transaction}，运输费用 ${a.transport}；市场 B：价格 ${b.price}，交易费用 ${b.transaction}，运输费用 ${b.transport}；主要市场：${pm}。`;
  },
  en: (input) => {
    const [a, b] = [marketAmounts(input, "A"), marketAmounts(input, "B")];
    const pm = principalMarketWords.en[input.principalMarket];
    return `Market A: price ${a.price}, transaction costs ${a.transaction}, transport costs ${a.transport}; market B: price ${b.price}, transaction costs ${b.transaction}, transport costs ${b.transport}; principal market: ${pm}.`;
  },
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${fairValueMeasurementTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${fairValueMeasurementTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, then the basis claim. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = fairValueMeasurementClaimFigures(result, input, demoAmount);
  const claim = fairValueMeasurementClaimText(language, result.claims, figures);
  return [facts[language](input), claim].join(separator[language]);
}

/**
 * FAMA-82 (D1321): the demo interpretation of FA-40, quoting only the context's own figures.
 * The claim is the sentence fair-value-measurement-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoFairValueMeasurement(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
