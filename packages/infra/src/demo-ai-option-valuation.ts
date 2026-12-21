import {
  type OptionValuationContext,
  optionValuationClaimFigures,
  optionValuationClaimInputs,
  optionValuationClaimText,
  optionValuationFieldText,
  optionValuationTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<OptionValuationContext, "input" | "result">;
type Input = OptionValuationContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** The five inputs normalised: the prices to the cent and grouped, the rates to two places. */
function shown(input: Input) {
  const text = (field: keyof Input) => optionValuationFieldText(field, input[field]);
  return {
    stock: demoAmount(text("stockPrice")),
    up: text("upMove"),
    down: text("downMove"),
    strike: demoAmount(text("strikePrice")),
    rate: text("riskFreeRate"),
  };
}

/** Step 1 of the answer (D1312 演示回答): the five inputs. */
const facts: Record<DemoLanguage, (input: Input) => string> = {
  zh: (input) => {
    const f = shown(input);
    return `股票现价 ${f.stock}，一期后上行 ${f.up}% 或下行 ${f.down}%，执行价格 ${f.strike}，一期无风险利率 ${f.rate}%。`;
  },
  en: (input) => {
    const f = shown(input);
    return `Stock price ${f.stock}; over one period it rises ${f.up}% or falls ${f.down}%; strike ${f.strike}; one-period risk-free rate ${f.rate}%.`;
  },
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${optionValuationTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${optionValuationTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the two claims, then the detail sentence. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const inputs = optionValuationClaimInputs(input);
  const figures = optionValuationClaimFigures(result, inputs, demoAmount);
  const claims = optionValuationClaimText(language, result.claims, figures);
  return [facts[language](input), ...claims].join(separator[language]);
}

/**
 * FAMA-78 (D1312): the demo interpretation of MA-35, quoting only the context's own figures.
 * The claims and the detail sentence are those option-valuation-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoOptionValuation(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
