import type { ExpectedCreditLossContext } from "@erp/core/application";
import {
  expectedCreditLossAnswerClaims,
  expectedLossUnchanged,
} from "@erp/core/contracts/expected-credit-loss";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<ExpectedCreditLossContext["result"], { status: "ok" }>;
type Row = Figures["excerpt"][number];
type Inputs = ExpectedCreditLossContext["inputs"];

/** A set longer than this is summarised by its totals only (D1070 case 8). */
const DETAILED_ROWS = 12;
const negative = (amount: string) => amount.startsWith("-");
const unsigned = (amount: string) => (negative(amount) ? amount.slice(1) : amount);
/** A validated decimal worth zero in any accepted spelling. */
const isZero = (amount: string) => /^-?0(?:\.0{1,2})?$/u.test(amount);
const summarised = (figures: Figures) => figures.assessmentRows > DETAILED_ROWS;

/** No effective rate: FIN-1's reason, with no figure to quote (the result has none). */
function refusalSentence(language: DemoLanguage, reason: string) {
  const below = reason === "rate_below_zero";
  if (language === "zh")
    return below
      ? "初始入账金额高于未折现的现金流合计，实际利率为负，本页不计算减值。请调整价款或交易费用。"
      : "初始入账金额低于每期 100 % 利率下的现值，实际利率超出上限，本页不计算减值。请调整价款或交易费用。";
  return below
    ? "The initial amount is above the undiscounted cash flows, so the effective rate would be negative and no impairment is calculated. Adjust the price or transaction costs."
    : "The initial amount is below the value at 100 % a period, so the effective rate is above the limit and no impairment is calculated. Adjust the price or transaction costs.";
}

/** The stages' measurement periods and the first assessment. */
function stageSentence(language: DemoLanguage, [first]: readonly Row[]) {
  if (!first) return "";
  if (language === "zh")
    return `阶段 1 计提 12 个月的预期信用损失，阶段 2、3 计提整个存续期的预期信用损失。第 1 期末为阶段 ${first.stage}，预期信用损失 ${first.expectedLoss} 元。`;
  return `Stage 1 provides for 12-month expected credit losses, stages 2 and 3 for lifetime losses. At the end of period 1 the stage is ${first.stage} and expected losses are ${first.expectedLoss}. `;
}

/** The basis follows the stage of the period before: stage 3 changes interest only from the next. */
function basisSentence(language: DemoLanguage, row: Row, firstOnCost: boolean) {
  const { period, stage, interestBasisAmount: basis, interestIncome: income } = row;
  const zh = language === "zh";
  if (stage === 3)
    return zh
      ? `第 ${period - 1} 期末判定为阶段 3，第 ${period} 期${firstOnCost ? "才" : ""}按摊余成本 ${basis} 元计息，利息收入 ${income} 元。`
      : `Stage 3 was assessed at the end of period ${period - 1}, so period ${period} earns interest on amortised cost ${basis}: ${income}. `;
  return zh
    ? `第 ${period} 期末阶段回到 ${stage}，但第 ${period} 期仍按摊余成本 ${basis} 元计息，利息收入 ${income} 元，下一期才恢复按账面余额计息。`
    : `The stage returns to ${stage} at the end of period ${period}, yet period ${period} still earns interest on amortised cost ${basis}: ${income}; the gross amount applies again only from the next period. `;
}

/**
 * The unwinding and this period's charge or reversal take the allowance to the expected loss; with
 * no impairment (`expectedCreditLossAnswerClaims`, FA18-3) the unwinding alone covers the increase.
 */
function allowanceSentence(language: DemoLanguage, row: Row, opening: string) {
  const { allowanceUnwinding: unwinding, impairment, expectedLoss } = row;
  const claim = expectedCreditLossAnswerClaims(row).impairment;
  if (claim === "none")
    return language === "zh"
      ? `少确认的 ${unwinding} 元计入损失准备，正好补足预期信用损失的增加，本期不计提也不转回，准备 ${opening} + ${unwinding} = ${expectedLoss} 元。`
      : `The ${unwinding} not recognised goes to the allowance and exactly covers the increase, so this period neither charges nor reverses: ${opening} + ${unwinding} = ${expectedLoss}. `;
  const reversal = claim === "reversal";
  const sum = `${opening} + ${unwinding} ${reversal ? "−" : "+"} ${unsigned(impairment)} = ${expectedLoss}`;
  const kept = expectedLossUnchanged(opening, expectedLoss);
  if (language === "zh")
    return `少确认的 ${unwinding} 元计入损失准备，所以本期只${reversal ? "转回" : "计提"} ${unsigned(impairment)} 元，准备 ${sum} 元。${kept ? `预期信用损失不变也有转回 ${unsigned(impairment)} 元，它抵消计入准备的差额。` : ""}`;
  return `The ${unwinding} not recognised goes to the allowance, so this period ${reversal ? "reverses" : "charges"} only ${unsigned(impairment)}: ${sum}. ${kept ? `Expected losses are unchanged, yet ${unsigned(impairment)} is reversed to offset the amount added to the allowance. ` : ""}`;
}
/** The last excerpt row earning interest on amortised cost, explained with the input before it. */
function amortisedCostSentences(language: DemoLanguage, figures: Figures, inputs: Inputs) {
  const row = figures.excerpt.findLast(({ interestBasis }) => interestBasis === "amortisedCost");
  if (!row || summarised(figures)) return "";
  const opening = inputs.assessments[row.period - 2]?.expectedLoss ?? "0.00";
  const allowance = isZero(row.allowanceUnwinding) ? "" : allowanceSentence(language, row, opening);
  const firstOnCost = inputs.assessments[row.period - 3]?.stage !== "3";
  return basisSentence(language, row, firstOnCost) + allowance;
}

/** The three totals, and a reminder when a later reversal follows from the interest assumption. */
function totalSentence(language: DemoLanguage, figures: Figures) {
  const {
    totalInterestIncome: income,
    totalImpairment: loss,
    closingLossAllowance: allowance,
  } = figures;
  const zh = language === "zh";
  // Opening at 0, a negative total means the unwinding exceeded the closing allowance: some was reversed.
  const reassess = summarised(figures) && negative(loss);
  if (zh)
    return `合计：利息收入 ${income} 元，信用减值损失 ${loss} 元，期末损失准备 ${allowance} 元。${reassess ? "合计为负，是因为假设票面利息照常收到：已发生信用减值后少确认的利息计入准备，其中一部分又作了转回。实际收到利息时，应重新评估预期信用损失。" : ""}`;
  return `Totals: interest income ${income}, credit impairment losses ${loss}, closing loss allowance ${allowance}.${reassess ? " The total is negative because coupons are assumed received: interest not recognised once credit-impaired goes to the allowance, and part of it is reversed. When interest is actually received, expected credit losses should be reassessed." : ""}`;
}

const principles = {
  zh: "会计原理：给定相同的损失准备变动，计息基础的切换只改变利息收入与信用减值损失的划分，不改变当期损益；阶段变化改变计量期间时，准备变动和损益会随之变化。E₀ = 0 是样例简化，初始确认时就应确认 12 个月的预期信用损失。购入或源生的已发生信用减值的资产不在本页，本页也不记账。",
  en: "Accounting principles: for the same allowance change, switching the interest basis only moves amounts between interest income and impairment losses, not profit or loss; a stage change that alters the measurement period changes both. E₀ = 0 simplifies the sample: 12-month losses are due at initial recognition. Purchased or originated credit-impaired assets are not on this page; nothing is posted.",
};

/**
 * FAMA-36 (D1070): the demo interpretation of a three-stage impairment, quoting the context's own
 * figures; a whole-set refusal quotes none, as its result has none.
 */
export function demoExpectedCreditLoss({
  inputs,
  result,
}: Pick<ExpectedCreditLossContext, "inputs" | "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "invalid"
      ? refusalSentence(language, result.reason)
      : (summarised(result) ? "" : stageSentence(language, result.excerpt)) +
        amortisedCostSentences(language, result, inputs) +
        totalSentence(language, result);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: principles.en,
    },
  };
}
