import {
  type ConvertibleBondClaimFigures,
  type ConvertibleBondContext,
  convertibleBondClaimFigures,
  convertibleBondClaimText,
  convertibleBondTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<ConvertibleBondContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** Step 1 of the answer (D1327 演示回答): the twelve inputs, as the claim sentences quote them. */
const facts: Record<DemoLanguage, (f: ConvertibleBondClaimFigures) => string> = {
  zh: (f) =>
    `面值 ${f.faceValue}，发行价格 ${f.issuePrice}，票面利率 ${f.couponRate}%，期限 ${f.term} 年；每张转换 ${f.conversionRatio} 股，股价 ${f.sharePrice}，年增长 ${f.growthRate}%；第 ${f.callYear} 年末按 ${f.callPrice} 赎回；普通债券利率 ${f.straightRate}%，税率 ${f.taxRate}%，股权成本 ${f.equityCost}%。`,
  en: (f) =>
    `Face ${f.faceValue}, price ${f.issuePrice}, coupon ${f.couponRate}%, ${f.term} years; converts into ${f.conversionRatio} shares at ${f.sharePrice}, growing ${f.growthRate}% a year; called at ${f.callPrice} at year ${f.callYear}; straight-bond rate ${f.straightRate}%, tax ${f.taxRate}%, cost of equity ${f.equityCost}%.`,
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${convertibleBondTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${convertibleBondTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method sentence, the conversion and range claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = convertibleBondClaimFigures(result, input, demoAmount);
  const claims = convertibleBondClaimText(language, result.claims, figures);
  return [facts[language](figures), ...claims].join(separator[language]);
}

/**
 * FAMA-85 (D1327): the demo interpretation of MA-39, quoting only the context's own figures.
 * The method and claim sentences are those convertible-bond-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoConvertibleBond(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
