import {
  type LessorLeaseContext,
  lessorLeaseClaimFigures,
  lessorLeaseClaimInputs,
  lessorLeaseClaimText,
  lessorLeaseDetailText,
  lessorLeaseFieldText,
  lessorLeaseTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<LessorLeaseContext, "input" | "result">;
type Input = LessorLeaseContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** The five inputs normalised: amounts and the rate to the cent and grouped, periods whole. */
function shown(input: Input) {
  const text = (field: keyof Input) => lessorLeaseFieldText(field, input[field]);
  return {
    rent: demoAmount(text("rent")),
    periods: text("periods"),
    rate: demoAmount(text("ratePercent")),
    residual: demoAmount(text("unguaranteedResidual")),
    life: text("usefulLife"),
  };
}

/** Step 1 of the answer (D1309 回答顺序): the five inputs. */
const facts: Record<DemoLanguage, (input: Input) => string> = {
  zh: (input) => {
    const f = shown(input);
    return `每期末收租金 ${f.rent}，租赁期 ${f.periods} 期，内含利率每期 ${f.rate}%，未担保余值 ${f.residual}，使用寿命 ${f.life} 期。`;
  },
  en: (input) => {
    const f = shown(input);
    return `Rent ${f.rent} at each period end for ${f.periods} periods, implicit rate ${f.rate}% a period, unguaranteed residual ${f.residual}, useful life ${f.life} periods.`;
  },
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${lessorLeaseTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${lessorLeaseTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the two claims, then the classification's detail. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = lessorLeaseClaimFigures(result, lessorLeaseClaimInputs(input), demoAmount);
  const claims = lessorLeaseClaimText(language, result.claims, figures);
  const detail = lessorLeaseDetailText(language, result.classification, figures);
  return [facts[language](input), ...claims, detail].join(separator[language]);
}

/**
 * FAMA-75 (D1309): the demo interpretation of FA-38, quoting only the context's own figures.
 * The claims are the sentences lessor-lease-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoLessorLease(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
