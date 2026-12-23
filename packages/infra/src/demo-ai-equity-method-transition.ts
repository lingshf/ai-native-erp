import {
  type EquityMethodTransitionContext,
  type EquityMethodTransitionInput,
  equityMethodTransitionClaimFigures,
  equityMethodTransitionClaimText,
  equityMethodTransitionFieldText,
  equityMethodTransitionTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<EquityMethodTransitionContext, "input" | "result">;
type Result = Exclude<Context["result"], { status: unknown }>;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

type Field = keyof EquityMethodTransitionInput;
/** A typed field as the facts quote it: amounts grouped and signed, percentages to two places. */
const percent = (input: EquityMethodTransitionInput, field: Field) =>
  equityMethodTransitionFieldText(input[field]);
const amount = (input: EquityMethodTransitionInput, field: Field) =>
  demoAmount(percent(input, field));

/** Step 1 of the answer (D1331 演示回答): the ten inputs. */
const facts: Record<DemoLanguage, (input: EquityMethodTransitionInput) => string> = {
  zh: (i) =>
    `原投资成本 ${amount(i, "originalCost")}、持股 ${percent(i, "originalPercent")}%，取得日可辨认净资产公允价值 ${amount(i, "acquisitionFairNetAssets")}；处置 ${percent(i, "disposedPercent")}%，价款 ${amount(i, "disposalProceeds")}；以前年度净利润 ${amount(i, "priorProfit")}、现金股利 ${amount(i, "priorDividends")}，本年处置前净利润 ${amount(i, "currentProfit")}，其他综合收益变动 ${amount(i, "ociChange")}；盈余公积提取比例 ${percent(i, "reserveRate")}%。`,
  en: (i) =>
    `Cost ${amount(i, "originalCost")} for ${percent(i, "originalPercent")}%, fair net assets ${amount(i, "acquisitionFairNetAssets")}; sold ${percent(i, "disposedPercent")}% for ${amount(i, "disposalProceeds")}; prior profit ${amount(i, "priorProfit")}, dividends ${amount(i, "priorDividends")}, this year ${amount(i, "currentProfit")}, OCI ${amount(i, "ociChange")}; reserve ${percent(i, "reserveRate")}%.`,
};

/** Step 2: the retained percentage, the retrospective adjustment and the carrying amount. */
const outcome: Record<DemoLanguage, (r: Result) => string> = {
  zh: (r) =>
    `剩余持股 ${r.remainingPercent}%：调整留存收益 ${demoAmount(r.retainedEarningsAdjustment)}，本年处置前净损益份额 ${demoAmount(r.currentShare)} 计入投资收益，其他综合收益份额 ${demoAmount(r.ociShare)}；追溯调整后的账面价值 ${demoAmount(r.adjustedCarryingAmount)}。`,
  en: (r) =>
    `Retained ${r.remainingPercent}%: retained earnings ${demoAmount(r.retainedEarningsAdjustment)}, this year's share ${demoAmount(r.currentShare)} to investment income, OCI ${demoAmount(r.ociShare)}; adjusted carrying amount ${demoAmount(r.adjustedCarryingAmount)}.`,
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${equityMethodTransitionTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${equityMethodTransitionTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the outcome, then the two claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = equityMethodTransitionClaimFigures(
    { ...result, disposalProceeds: equityMethodTransitionFieldText(input.disposalProceeds) },
    demoAmount,
  );
  const claims = equityMethodTransitionClaimText(language, result.claims, figures);
  return [facts[language](input), outcome[language](result), ...claims].join(separator[language]);
}

/**
 * FAMA-86 (D1331): the demo interpretation of FA-42, quoting only the context's own figures. The
 * claim sentences are those equity-method-transition-claim-text.ts gives for `result.claims`,
 * the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoEquityMethodTransition(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
