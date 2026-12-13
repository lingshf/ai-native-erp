import {
  type AssetGroupImpairmentContext,
  assetGroupImpairmentClaimFigures,
  assetGroupImpairmentClaimText,
  assetGroupImpairmentPrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<AssetGroupImpairmentContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const separator = { zh: "", en: " " };

// The task book's teaching paragraph: ASBE 8's fixed note, then that nothing is posted.
const principles = {
  zh: `会计原理：${assetGroupImpairmentPrinciple("zh")}本页只计算，不记账。`,
  en: `Principles: ${assetGroupImpairmentPrinciple("en")} Nothing is posted.`,
};

/** The claims in the task book's order: basis, shortfall, goodwill, floor, unallocated. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const figures = assetGroupImpairmentClaimFigures(result, input);
  const text = assetGroupImpairmentClaimText(language, result.claims, figures);
  return [text.basis, text.impairment, text.goodwill, text.floor, text.unallocated]
    .filter(Boolean)
    .join(separator[language]);
}

/**
 * FAMA-55 (D1192): the demo interpretation of FA-28, quoting only the context's own figures.
 * Every claim is the sentence asset-group-impairment-claim-text.ts gives for `result.claims`,
 * the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoAssetGroupImpairment(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
