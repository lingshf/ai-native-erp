import {
  type BondValuationContext,
  type BondValuationContextResult,
  bondValuationClaimFigures,
  bondValuationClaimText,
  bondValuationFieldText,
  bondValuationTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<BondValuationContext, "input" | "result">;
type Input = BondValuationContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** A typed amount or percentage (field rules passed) normalised to the cent and grouped. */
const typed = (field: Exclude<keyof Input, "years">, input: Input) =>
  demoAmount(bondValuationFieldText(field, input[field]));
/** The term as its normalised whole number ("05" → "5"). */
const term = (input: Input) => bondValuationFieldText("years", input.years);

interface Words {
  /** Step 1: the five inputs. */
  readonly facts: (i: Input) => string;
  /** Step 3: the annual interest and the two present values, which no claim quotes. */
  readonly details: (r: BondValuationContextResult) => string;
  readonly separator: string;
}

/** Steps 1 and 3 of the answer (D1285 回答顺序); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i) =>
      `面值 ${typed("faceValue", i)}，票面利率 ${typed("couponRate", i)}%，每年付息一次，期限 ${term(i)} 年，折现率 ${typed("discountRate", i)}%，市场价格 ${typed("price", i)}。`,
    details: (r) =>
      `每年利息 ${demoAmount(r.annualInterest)}，利息现值 ${demoAmount(r.interestPresentValue)}，本金现值 ${demoAmount(r.principalPresentValue)}。`,
    separator: "",
  },
  en: {
    facts: (i) =>
      `Face value ${typed("faceValue", i)}, coupon rate ${typed("couponRate", i)}% paid once a year, term ${term(i)} years, discount rate ${typed("discountRate", i)}%, market price ${typed("price", i)}.`,
    details: (r) =>
      `Annual interest ${demoAmount(r.annualInterest)}; present value of interest ${demoAmount(r.interestPresentValue)}; present value of principal ${demoAmount(r.principalPresentValue)}.`,
    separator: " ",
  },
};

// Step 4: the teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${bondValuationTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${bondValuationTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the claims, then the interest and present values. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const inputs = {
    faceValue: bondValuationFieldText("faceValue", input.faceValue),
    price: bondValuationFieldText("price", input.price),
  };
  const figures = bondValuationClaimFigures(result, inputs, demoAmount);
  const claims = bondValuationClaimText(language, result.claims, figures);
  return [say.facts(input), ...claims, say.details(result)].join(say.separator);
}

/**
 * FAMA-71 (D1285): the demo interpretation of MA-30, quoting only the context's own figures.
 * The claims are the sentences bond-valuation-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoBondValuation(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
