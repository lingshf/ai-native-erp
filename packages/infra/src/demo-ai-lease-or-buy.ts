import {
  type LeaseOrBuyContext,
  leaseOrBuyClaimFigures,
  leaseOrBuyClaimText,
  leaseOrBuyFieldText,
  leaseOrBuyTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<LeaseOrBuyContext, "input" | "result">;
type Input = LeaseOrBuyContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** The eight inputs normalised: amounts grouped, the lives whole, rates to two places. */
function shown(input: Input) {
  const text = (field: keyof Input) => leaseOrBuyFieldText(field, input[field]);
  return {
    cost: demoAmount(text("purchaseCost")),
    taxLife: text("taxLife"),
    term: text("leaseTerm"),
    residual: demoAmount(text("residualProceeds")),
    rent: demoAmount(text("annualRent")),
    tax: text("taxRate"),
    borrowing: text("borrowingRate"),
    residualRate: text("residualRate"),
  };
}

/** Step 1 of the answer (D1311 演示回答): the eight inputs. */
const facts: Record<DemoLanguage, (input: Input) => string> = {
  zh: (input) => {
    const f = shown(input);
    return `设备购置成本 ${f.cost}，税法折旧年限 ${f.taxLife} 年，租期 ${f.term} 年，期末残值变现 ${f.residual}，每年年末租金 ${f.rent}；所得税税率 ${f.tax}%，税前借款利率 ${f.borrowing}%，残值折现率 ${f.residualRate}%。`;
  },
  en: (input) => {
    const f = shown(input);
    return `Cost ${f.cost}, tax life ${f.taxLife} years, lease term ${f.term} years, residual proceeds ${f.residual}, year-end rent ${f.rent}; tax rate ${f.tax}%, pre-tax borrowing rate ${f.borrowing}%, residual discount rate ${f.residualRate}%.`;
  },
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${leaseOrBuyTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${leaseOrBuyTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the two claims, then the detail sentence. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const residualProceeds = leaseOrBuyFieldText("residualProceeds", input.residualProceeds);
  const figures = leaseOrBuyClaimFigures(result, residualProceeds, demoAmount);
  const claims = leaseOrBuyClaimText(language, result.claims, figures);
  return [facts[language](input), ...claims].join(separator[language]);
}

/**
 * FAMA-77 (D1311): the demo interpretation of MA-34, quoting only the context's own figures.
 * The claims and the detail sentence are those lease-or-buy-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoLeaseOrBuy(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
