import {
  type EnterpriseValuationContext,
  type EnterpriseValuationContextResult,
  enterpriseValuationClaimFigures,
  enterpriseValuationClaimText,
  enterpriseValuationFieldText,
  enterpriseValuationTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<EnterpriseValuationContext, "input" | "result">;
type Input = EnterpriseValuationContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** A typed amount or percentage (field rules passed) normalised to the cent and grouped. */
const typed = (text: string) => demoAmount(enterpriseValuationFieldText(text));

interface Words {
  /** Step 1: the six inputs. */
  readonly facts: (i: Input) => string;
  /** Step 3: the present values by year and the terminal value, which no claim quotes. */
  readonly details: (r: EnterpriseValuationContextResult) => string;
  readonly separator: string;
}

const pv = (r: EnterpriseValuationContextResult) =>
  [r.presentValue1, r.presentValue2, r.presentValue3].map(demoAmount);

/** Steps 1 and 3 of the answer (D1299 回答顺序); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i) =>
      `第 1 至 3 年实体现金流量 ${typed(i.fcf1)}、${typed(i.fcf2)}、${typed(i.fcf3)}，加权平均资本成本 ${typed(i.wacc)}%，永续增长率 ${typed(i.growthRate)}%，净债务 ${typed(i.netDebt)}。`,
    details: (r) => {
      const [pv1, pv2, pv3] = pv(r);
      return `各年现值 ${pv1}、${pv2}、${pv3}，终值 ${demoAmount(r.terminalValue)}。`;
    },
    separator: "",
  },
  en: {
    facts: (i) =>
      `Free cash flow for years 1 to 3 ${typed(i.fcf1)}, ${typed(i.fcf2)} and ${typed(i.fcf3)}, weighted average cost of capital ${typed(i.wacc)}%, perpetual growth rate ${typed(i.growthRate)}%, net debt ${typed(i.netDebt)}.`,
    details: (r) => {
      const [pv1, pv2, pv3] = pv(r);
      return `Present values by year ${pv1}, ${pv2} and ${pv3}; terminal value ${demoAmount(r.terminalValue)}.`;
    },
    separator: " ",
  },
};

// Step 4: the teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${enterpriseValuationTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${enterpriseValuationTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the claims, then the present values and terminal value. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const say = words[language];
  const netDebt = enterpriseValuationFieldText(input.netDebt);
  const figures = enterpriseValuationClaimFigures(result, netDebt, demoAmount);
  const claims = enterpriseValuationClaimText(language, result.claims, figures);
  return [say.facts(input), ...claims, say.details(result)].join(say.separator);
}

/**
 * FAMA-73 (D1299): the demo interpretation of MA-32, quoting only the context's own figures.
 * The claims are the sentences enterprise-valuation-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoEnterpriseValuation(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
