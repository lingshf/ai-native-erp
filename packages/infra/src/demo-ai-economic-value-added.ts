import {
  type EconomicValueAddedContext,
  economicValueAddedClaimFigures,
  economicValueAddedClaimText,
  economicValueAddedPrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<EconomicValueAddedContext, "input" | "result">;
type Shown = ReturnType<typeof economicValueAddedClaimFigures>;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** A two-place decimal string with its yuan grouped by thousands. */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** The figures before the claims: the adjustment and NOPAT, then the capital and its charge. */
const figures: Record<DemoLanguage, (shown: Shown, capital: string) => string> = {
  zh: (f, capital) =>
    `税后调整额 ${f.adjustment}，税后净营业利润 ${f.nopat}。` +
    `调整后资本 ${capital}，资本成本 ${f.charge}。`,
  en: (f, capital) =>
    `After-tax adjustment ${f.adjustment}; NOPAT ${f.nopat}. ` +
    `Adjusted capital ${capital}; capital charge ${f.charge}.`,
};
const separator = { zh: "", en: " " };

// The task book's last step of the answer: the fixed note, then that nothing is posted.
const principles = {
  zh: `会计原理：${economicValueAddedPrinciple("zh")}本页只计算，不记账。`,
  en: `Accounting principles: ${economicValueAddedPrinciple("en")} Nothing is posted.`,
};

/** The answer in the task book's order: figures, EVA and value, profit, the combination, ROIC. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const shown = economicValueAddedClaimFigures(result, input, grouped);
  const claims = economicValueAddedClaimText(language, result.claims, shown);
  const said = [figures[language](shown, grouped(result.capital)), claims.value, claims.profit];
  if (claims.combined) said.push(claims.combined);
  return [...said, claims.roic].join(separator[language]);
}

/**
 * FAMA-57 (D1213): the demo interpretation of MA-24, quoting only the context's own figures.
 * Every claim is the sentence economic-value-added-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoEconomicValueAdded(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
