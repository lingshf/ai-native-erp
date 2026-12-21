import {
  type BusinessCombinationContext,
  businessCombinationClaimFigures,
  businessCombinationClaimInputs,
  businessCombinationClaimText,
  businessCombinationFieldText,
  businessCombinationTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<BusinessCombinationContext, "input" | "result">;
type Input = BusinessCombinationContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** The five numbers normalised: amounts to the cent and grouped, the share to two places. */
function shown(input: Input) {
  const amount = (field: Exclude<keyof Input, "controlType">) =>
    demoAmount(businessCombinationFieldText(field, input[field]));
  return {
    consideration: amount("consideration"),
    share: businessCombinationFieldText("sharePercent", input.sharePercent),
    book: amount("bookNetAssets"),
    fair: amount("fairNetAssets"),
    premium: amount("sharePremium"),
  };
}

/** Step 1 of the answer (D1315 回答顺序): the five numbers. */
const facts: Record<DemoLanguage, (input: Input) => string> = {
  zh: (input) => {
    const f = shown(input);
    return `以银行存款 ${f.consideration} 取得被合并方 ${f.share}% 的股权：被合并方账面净资产 ${f.book}，可辨认净资产公允价值 ${f.fair}，合并方资本公积（股本溢价）${f.premium}。`;
  },
  en: (input) => {
    const f = shown(input);
    return `Paid ${f.consideration} in cash for ${f.share}% of the acquiree: book net assets ${f.book}, identifiable net assets at fair value ${f.fair}, acquirer's share premium ${f.premium}.`;
  },
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${businessCombinationTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${businessCombinationTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, then the combination type's claim and the consideration's. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const inputs = businessCombinationClaimInputs(input);
  const figures = businessCombinationClaimFigures(result, inputs, demoAmount);
  const claims = businessCombinationClaimText(language, result.claims, figures);
  return [facts[language](input), ...claims].join(separator[language]);
}

/**
 * FAMA-79 (D1315): the demo interpretation of FA-39, quoting only the context's own figures.
 * The claims are the sentences business-combination-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoBusinessCombination(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
