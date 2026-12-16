import {
  type ErrorCorrectionContext,
  type ErrorCorrectionContextResult,
  errorCorrectionClaimFigures,
  errorCorrectionClaimText,
  errorCorrectionTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<ErrorCorrectionContext, "input" | "result">;
type Input = ErrorCorrectionContext["input"];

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
  readonly facts: (i: Input) => string;
  /** Step 3 for a retrospective restatement: the tax, net profit and opening retained earnings. */
  readonly restated: (r: ErrorCorrectionContextResult) => string;
  /** Step 3 for a current-period correction: only this period's tax and net profit. */
  readonly currentPeriod: (r: ErrorCorrectionContextResult) => string;
  readonly separator: string;
}

/** Steps 1 and 3 of the answer (D1263 回答顺序); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i) =>
      `原已确认的费用 ${typed(i.recordedExpense)}，应确认的费用 ${typed(i.correctExpense)}，所得税税率 ${typed(i.taxRate)}%，法定盈余公积提取比例 ${typed(i.reserveRate)}%。`,
    restated: (r) =>
      `所得税费用调减 ${demoAmount(r.taxExpenseReduction)}，净利润调减 ${demoAmount(r.netProfitReduction)}，年初盈余公积调减 ${demoAmount(r.surplusReserveReduction)}，年初未分配利润调减 ${demoAmount(r.retainedEarningsReduction)}；负数表示相反方向。`,
    currentPeriod: (r) =>
      `本期所得税费用调减 ${demoAmount(r.taxExpenseReduction)}，本期净利润调减 ${demoAmount(r.netProfitReduction)}；负数表示相反方向。`,
    separator: "",
  },
  en: {
    facts: (i) =>
      `Expense recorded ${typed(i.recordedExpense)}, expense that should have been recorded ${typed(i.correctExpense)}, income tax rate ${typed(i.taxRate)}%, statutory surplus reserve rate ${typed(i.reserveRate)}%.`,
    restated: (r) =>
      `Income tax expense decreases by ${demoAmount(r.taxExpenseReduction)}, net profit by ${demoAmount(r.netProfitReduction)}, the opening surplus reserve by ${demoAmount(r.surplusReserveReduction)} and the opening undistributed profit by ${demoAmount(r.retainedEarningsReduction)}; a negative amount means the opposite direction.`,
    currentPeriod: (r) =>
      `This period's income tax expense decreases by ${demoAmount(r.taxExpenseReduction)} and its net profit by ${demoAmount(r.netProfitReduction)}; a negative amount means the opposite direction.`,
    separator: " ",
  },
};

// Step 4: the teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${errorCorrectionTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${errorCorrectionTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the claims, then the changes the method makes. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const claims = errorCorrectionClaimText(
    language,
    result.claims,
    errorCorrectionClaimFigures(result, demoAmount),
  );
  const restated = result.claims.method === "retrospective_restatement";
  const changes = restated ? say.restated(result) : say.currentPeriod(result);
  return [say.facts(input), ...claims, changes].join(say.separator);
}

/**
 * FAMA-67 (D1263): the demo interpretation of FA-35, quoting only the context's own figures.
 * The claims are the sentences error-correction-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31). An immaterial error's R
 * and U are zero by rule and are not read out: opening retained earnings are not adjusted.
 */
export function demoErrorCorrection(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
