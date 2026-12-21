import {
  type SustainableGrowthContext,
  sustainableGrowthClaimFigures,
  sustainableGrowthClaimInputs,
  sustainableGrowthClaimText,
  sustainableGrowthFieldText,
  sustainableGrowthTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<SustainableGrowthContext, "input" | "result">;
type Input = SustainableGrowthContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** The five inputs normalised to two places and grouped. */
function shown(input: Input) {
  const text = (field: keyof Input) => demoAmount(sustainableGrowthFieldText(field, input[field]));
  return {
    margin: text("profitMargin"),
    turnover: text("assetTurnover"),
    multiplier: text("equityMultiplier"),
    retention: text("retentionRatio"),
    growth: text("plannedGrowth"),
  };
}

/** Step 1 of the answer (D1316 演示回答): the five inputs. */
const facts: Record<DemoLanguage, (input: Input) => string> = {
  zh: (input) => {
    const f = shown(input);
    return `销售净利率 ${f.margin}%，期末总资产周转次数 ${f.turnover}，期末权益乘数 ${f.multiplier}，利润留存率 ${f.retention}%，计划增长率 ${f.growth}%。`;
  },
  en: (input) => {
    const f = shown(input);
    return `Net profit margin ${f.margin}%, asset turnover ${f.turnover}, equity multiplier ${f.multiplier} (closing balances), retention ratio ${f.retention}%, planned growth ${f.growth}%.`;
  },
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${sustainableGrowthTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${sustainableGrowthTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method sentence, then the gap claim. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const inputs = sustainableGrowthClaimInputs(input);
  const figures = sustainableGrowthClaimFigures(result, inputs, demoAmount);
  const claims = sustainableGrowthClaimText(language, result.claims, figures);
  return [facts[language](input), ...claims].join(separator[language]);
}

/**
 * FAMA-80 (D1316): the demo interpretation of MA-36, quoting only the context's own figures.
 * The method and claim sentences are those sustainable-growth-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoSustainableGrowth(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
