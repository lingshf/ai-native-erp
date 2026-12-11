import type { DebtInvestmentContext } from "@erp/core/application";
import { debtInvestmentAnswerClaims, hundredths } from "@erp/core/contracts/debt-investment";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = DebtInvestmentContext["result"];
type Figures = Extract<Result, { status: "ok" }>;
type Refusal = Extract<Result, { status: "invalid" }>;
type Inputs = DebtInvestmentContext["inputs"];

/**
 * Why the initial amount includes the transaction costs, and premium or discount. At par the next
 * sentence (FA15-2) says there is no adjustment, so this one does not repeat it.
 */
function amountSentence(language: DemoLanguage, inputs: Inputs, figures: Figures) {
  const { initialAmount, interestAdjustment } = figures;
  const zh = language === "zh";
  const kind = interestAdjustment.startsWith("-") ? "discount" : "premium";
  const atPar = Number(interestAdjustment) === 0;
  if (zh)
    return `初始入账金额是价款 ${inputs.price} 元加交易费用 ${inputs.transactionCosts} 元，为 ${initialAmount} 元——交易费用计入投资成本。${atPar ? "" : `与面值 ${inputs.faceValue} 元之差 ${interestAdjustment} 元记入利息调整（${kind === "discount" ? "折价" : "溢价"}）。`}`;
  return `Initial amount: price ${inputs.price} plus transaction costs ${inputs.transactionCosts} = ${initialAmount}, all part of the investment's cost. ${atPar ? "" : `Less face value ${inputs.faceValue}, ${interestAdjustment} is the interest adjustment (a ${kind}). `}`;
}

/**
 * Where the initial amount sits against face value (FA15-2), by the sign of `interestAdjustment`.
 * The effective and coupon rates are quoted but never compared: coupons round to the cent first.
 */
function rateSentence(language: DemoLanguage, inputs: Inputs, figures: Figures) {
  const { effectiveRatePercent: rate, interestAdjustment } = figures;
  const coupon = inputs.couponRatePercent;
  const adjustment = hundredths(interestAdjustment);
  if (language === "zh") {
    const howRate = `实际利率 ${rate} % 由入账金额与各期现金流（票面利息舍入到分）求得，票面利率为 ${coupon} %`;
    if (adjustment === 0n) return `入账金额等于面值，没有利息调整。${howRate}。`;
    const side = adjustment < 0n ? "低于面值（折价）" : "高于面值（溢价）";
    return `入账金额${side}。${howRate}；各期利息收入与票面利息之差合计正好摊完利息调整。`;
  }
  const zeroRate = debtInvestmentAnswerClaims(inputs, figures).coupon === "zeroRate";
  // D990: with no coupon the clause after the schedule says so; English omits "coupon rate 0.00 %".
  const couponRate = zeroRate ? "" : `; coupon rate ${coupon} %`;
  const howRate = `The effective rate ${rate} % fits the initial amount to the cent-rounded cash flows${couponRate}.`;
  if (adjustment === 0n)
    return `The initial amount equals face value: there is no adjustment. ${howRate} `;
  // The amount sentence already names the discount or premium against face value.
  return `${howRate} Income less coupon amortises it in full. `;
}

/** Why no coupon entry exists, by `debtInvestmentAnswerClaims` (FA15-3); empty when a coupon is paid. */
function noCouponClause(language: DemoLanguage, inputs: Inputs, figures: Figures) {
  const { coupon } = debtInvestmentAnswerClaims(inputs, figures);
  const zh = language === "zh";
  if (coupon === "zeroRate")
    return zh
      ? "零息债券每期没有票面利息，利息收入全部计入摊余成本，所以没有收取利息的分录。"
      : " With no coupon, income adds to amortised cost: there is no cash-collection entry.";
  if (coupon === "roundsToZero")
    return zh
      ? `票面利率 ${inputs.couponRatePercent} % 不为 0，但每期票面利息舍入到分为 0.00，所以没有收取利息的分录。`
      : ` The coupon rate ${inputs.couponRatePercent} % is not 0, but each coupon rounds to 0.00, so there is no cash-collection entry.`;
  return "";
}

/** The schedule's first and last rows, the total, and that it ends at the face value. */
function scheduleSentence(language: DemoLanguage, inputs: Inputs, figures: Figures) {
  const [first] = figures.scheduleExcerpt;
  const last = figures.scheduleExcerpt.at(-1);
  if (!first || !last) return "";
  const clause = noCouponClause(language, inputs, figures);
  if (language === "zh")
    return `第 1 期利息收入 ${first.interestIncome} 元，第 ${last.period} 期 ${last.interestIncome} 元；到期摊余成本为 ${last.closing} 元，等于面值；合计利息收入 ${figures.totalInterestIncome} 元。${clause}`;
  return `Interest income: period 1 ${first.interestIncome}, period ${last.period} ${last.interestIncome}; amortised cost ends at face value ${last.closing}; total ${figures.totalInterestIncome}.${clause}`;
}

/** Cases 6 and 7: why no effective rate exists; no schedule figure is quoted. */
function refusalSentence(
  language: DemoLanguage,
  { reason, initialAmount, undiscountedCashFlows }: Refusal,
) {
  const zh = language === "zh";
  if (reason === "rate_below_zero")
    return zh
      ? `初始入账金额 ${initialAmount} 元高于未折现的现金流合计 ${undiscountedCashFlows} 元：收回的钱比付出的少，实际利率为负，本页不计算。请调整价款或交易费用。`
      : `The initial amount of ${initialAmount} is above the undiscounted cash flows of ${undiscountedCashFlows}: less comes back than was paid, so the effective rate would be negative and this page does not calculate it. Adjust the price or transaction costs.`;
  return zh
    ? `初始入账金额 ${initialAmount} 元低于按每期 100% 折现的现金流现值（未折现合计 ${undiscountedCashFlows} 元）：实际利率超过每期 100%，本页不计算。请检查价款。`
    : `The initial amount of ${initialAmount} is below the cash flows' present value at 100 % a period (undiscounted, ${undiscountedCashFlows}): the effective rate would exceed 100 % a period, so this page does not calculate it. Check the price.`;
}

const outOfScope = {
  zh: "分类判断、减值、公允价值计量与记账不在本页。",
  en: "Classification, impairment, fair value measurement and posting are not covered here.",
};
const principles = {
  zh: `会计原理：摊余成本——以摊余成本计量的债权投资按初始入账金额确认，此后每期加上利息收入、减去收到的票面利息。实际利率法：实际利率是使未来现金流现值等于初始入账金额的折现率；折价时利息调整借方摊销，溢价时贷方摊销。教材常把实际利率取整（如 10%），最后一期要倒挤尾差；本页按精确实际利率计算，每期余额取剩余现金流按该利率的现值舍入到分，所以不累积误差、最后一期不倒挤。${outOfScope.zh}`,
  en: `Accounting principles: amortised cost starts at the initial amount; each period adds interest income and deducts the coupon received. Effective interest method: the rate discounts future cash flows to exactly the initial amount; a discount is amortised by debiting the adjustment, a premium by crediting it. Textbooks round the rate and plug the last period; here each balance is the exact present value of what remains, rounded to the cent: no plug. ${outOfScope.en}`,
};
/** Cases 6 and 7's principles: the rate's definition only, with no schedule to speak of. */
const refusalPrinciples = {
  zh: `会计原理：实际利率是使未来现金流现值等于初始入账金额的折现率；入账金额高于未折现合计或低于按 100% 折现的现值时，在本页的范围内求不出。${outOfScope.zh}`,
  en: `Accounting principles: the effective rate discounts the future cash flows to exactly the initial amount; when that amount is above their undiscounted sum or below their value at 100 % a period, no rate in this page's range exists. ${outOfScope.en}`,
};

/**
 * FAMA-33 (D1055): the demo interpretation of a debt investment at amortised cost, quoting the
 * context's own figures and stating only what they show. A refusal quotes no schedule figure.
 */
export function demoDebtInvestment({
  inputs,
  result,
}: Pick<DebtInvestmentContext, "inputs" | "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "invalid"
      ? refusalSentence(language, result)
      : amountSentence(language, inputs, result) +
        rateSentence(language, inputs, result) +
        scheduleSentence(language, inputs, result);
  const shown = result.status === "invalid" ? refusalPrinciples : principles;
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: shown.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: shown.en,
    },
  };
}
