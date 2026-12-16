import {
  type DividendPolicyContext,
  type DividendPolicyContextResult,
  dividendPolicyClaimFigures,
  dividendPolicyClaimText,
  dividendPolicyTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<DividendPolicyContext, "input" | "result">;
type Input = DividendPolicyContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** A typed number (field rules passed: at most two places, never negative) grouped to the cent. */
function typed(text: string): string {
  const [whole = "0", part = ""] = text.trim().split(".");
  return demoAmount(`${BigInt(whole)}.${part.padEnd(2, "0")}`);
}

interface Words {
  /** Step 1: net income, the investment and the equity share; the payout ratio is in a claim. */
  readonly facts: (i: Input) => string;
  /** Step 3: both policies' retained earnings, the amounts no claim quotes. */
  readonly retained: (r: DividendPolicyContextResult) => string;
  readonly separator: string;
}

/** Steps 1 and 3 of the answer (D1265 回答顺序); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i) =>
      `本年净利润 ${typed(i.netIncome)}，下年投资所需资金 ${typed(i.investmentRequirement)}，目标资本结构中权益资金比例 ${typed(i.targetEquityRatio)}%。`,
    retained: (r) =>
      `留存收益：剩余股利政策 ${demoAmount(r.residualRetained)}，固定股利支付率政策 ${demoAmount(r.fixedRetained)}。`,
    separator: "",
  },
  en: {
    facts: (i) =>
      `Net income ${typed(i.netIncome)}, capital needed ${typed(i.investmentRequirement)}, equity share ${typed(i.targetEquityRatio)}%.`,
    retained: (r) =>
      `Retained earnings: ${demoAmount(r.residualRetained)} under the residual policy, ${demoAmount(r.fixedRetained)} under the fixed payout policy.`,
    separator: " ",
  },
};

// Step 4: the teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${dividendPolicyTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${dividendPolicyTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the claims, then both policies' retained earnings. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const payout = `${typed(input.payoutRatio)}%`;
  const figures = dividendPolicyClaimFigures(result, payout, demoAmount);
  const claims = dividendPolicyClaimText(language, result.claims, figures);
  return [say.facts(input), ...claims, say.retained(result)].join(say.separator);
}

/**
 * FAMA-68 (D1265): the demo interpretation of MA-28, quoting only the context's own figures.
 * The claims are the sentences dividend-policy-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoDividendPolicy(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
