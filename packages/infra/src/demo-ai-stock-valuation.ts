import {
  type StockValuationContext,
  type StockValuationContextResult,
  stockValuationClaimFigures,
  stockValuationClaimText,
  stockValuationFieldText,
  stockValuationTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<StockValuationContext, "input" | "result">;
type Input = StockValuationContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** A typed amount or percentage (field rules passed) normalised to the cent and grouped. */
const typed = (text: string) => demoAmount(stockValuationFieldText(text));

interface Words {
  /** Step 1: the four inputs. */
  readonly facts: (i: Input) => string;
  /** Step 3: next year's dividend, which no claim quotes. */
  readonly details: (r: StockValuationContextResult) => string;
  readonly separator: string;
}

/** Steps 1 and 3 of the answer (D1290 回答顺序); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i) =>
      `最近一期每股股利 ${typed(i.dividend)}，股利增长率 ${typed(i.growthRate)}%，必要报酬率 ${typed(i.requiredReturn)}%，市场价格 ${typed(i.price)}。`,
    details: (r) => `预计下一年每股股利 ${demoAmount(r.nextDividend)}。`,
    separator: "",
  },
  en: {
    facts: (i) =>
      `Latest dividend per share ${typed(i.dividend)}, dividend growth rate ${typed(i.growthRate)}%, required return ${typed(i.requiredReturn)}%, market price ${typed(i.price)}.`,
    details: (r) => `Expected dividend per share next year ${demoAmount(r.nextDividend)}.`,
    separator: " ",
  },
};

// Step 4: the teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${stockValuationTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${stockValuationTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the claims, then next year's dividend. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const say = words[language];
  const inputs = {
    growthRate: typed(input.growthRate),
    requiredReturn: typed(input.requiredReturn),
    price: stockValuationFieldText(input.price),
  };
  const figures = stockValuationClaimFigures(result, inputs, demoAmount);
  const claims = stockValuationClaimText(language, result.claims, figures);
  return [say.facts(input), ...claims, say.details(result)].join(say.separator);
}

/**
 * FAMA-72 (D1290): the demo interpretation of MA-31, quoting only the context's own figures.
 * The claims are the sentences stock-valuation-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoStockValuation(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
