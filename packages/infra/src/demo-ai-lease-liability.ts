import type { LeaseLiabilityContext } from "@erp/core/application";
import { leaseLiabilityAnswerClaims } from "@erp/core/contracts/lease-liability";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = LeaseLiabilityContext["result"];
type Inputs = LeaseLiabilityContext["inputs"];

/** Why the liability is a present value, and in advance why it holds one payment fewer. */
function liabilitySentence(language: DemoLanguage, inputs: Inputs, figures: Figures) {
  const { leaseLiability, scheduleRows: unpaid } = figures;
  const zh = language === "zh";
  const advance = inputs.timing === "start";
  if (zh)
    return advance
      ? `期初付款时第一笔付款在开始日已付，现值少折一期：只把尚未支付的 ${unpaid} 期付款折现，租赁负债为 ${leaseLiability} 元。`
      : `租赁负债是尚未支付的 ${unpaid} 期付款按每期利率折回开始日的现值，即 ${leaseLiability} 元。`;
  return advance
    ? `Paying in advance settles the first payment at commencement, so the present value has one period fewer: the ${unpaid} unpaid payments give a lease liability of ${leaseLiability}. `
    : `The lease liability is the ${unpaid} unpaid payments discounted to commencement at the period rate: ${leaseLiability}. `;
}

/** Why the right-of-use asset adds what was paid and the initial direct costs. */
function assetSentence(language: DemoLanguage, inputs: Inputs, figures: Figures) {
  const { paidAtCommencement: paid, rightOfUseAsset } = figures;
  const costs = inputs.initialDirectCosts;
  return language === "zh"
    ? `使用权资产是取得使用权的全部成本：负债加上开始日已付 ${paid} 元和初始直接费用 ${costs} 元，为 ${rightOfUseAsset} 元。`
    : `The right-of-use asset is the full cost of the right: the liability plus ${paid} paid at commencement and ${costs} of direct costs, ${rightOfUseAsset}. `;
}

/**
 * How interest moves, by `leaseLiabilityAnswerClaims` (FA14-3): one period has no trend; a fall is
 * said only when the last row's interest is below the first's. At a zero rate, only that the
 * liability is the payments' sum.
 */
function interestSentence(language: DemoLanguage, inputs: Inputs, figures: Figures) {
  const zh = language === "zh";
  if (Number(inputs.ratePercent) === 0)
    return zh
      ? `利率为 0 时不折现，租赁负债就等于尚未支付的付款合计。`
      : "At a zero rate nothing is discounted, so the lease liability equals the sum of the unpaid payments.";
  const [first] = figures.scheduleExcerpt;
  const last = figures.scheduleExcerpt.at(-1);
  if (!first || !last) return "";
  const total = figures.totalInterest;
  const trend = leaseLiabilityAnswerClaims(figures).interestTrend;
  if (trend === "singleRow")
    return zh
      ? `只有 1 期，利息 ${first.interest} 元；合计利息 ${total} 元。`
      : `There is one period, with interest ${first.interest}; total interest is ${total}.`;
  if (trend === "notFalling")
    return zh
      ? `第 1 期利息 ${first.interest} 元，最后一期 ${last.interest} 元；合计利息 ${total} 元。`
      : `Period 1 carries ${first.interest} of interest and the last period ${last.interest}; total interest is ${total}.`;
  return zh
    ? `第 1 期利息 ${first.interest} 元；付款先冲利息、余下的才减本金，负债余额变小，利息随之总体下降（舍入到分，个别期可差一分），最后一期为 ${last.interest} 元；合计利息 ${total} 元。`
    : `Period 1 carries ${first.interest} of interest; payments settle interest, then principal; as the balance shrinks interest broadly falls (rounding may lift a period by 0.01), to ${last.interest} in the last; total interest is ${total}.`;
}

/** Case 4's single payment at commencement: nothing is left to discount. */
function nothingUnpaidSentence(language: DemoLanguage, { rightOfUseAsset }: Figures) {
  return language === "zh"
    ? `唯一一期付款已在开始日付清，没有尚未支付的付款，所以没有租赁负债（0.00 元），也没有摊销表；使用权资产为 ${rightOfUseAsset} 元。`
    : `The only payment was made at commencement, so nothing is unpaid: there is no lease liability (0.00) and no schedule; the right-of-use asset is ${rightOfUseAsset}.`;
}

const outOfScope = {
  zh: "短期 / 低价值豁免与折旧不在本页。",
  en: "Short-term and low-value exemptions and depreciation are not covered here.",
};
const principles = {
  zh: `会计原理：租赁上表——承租人确认使用权资产与租赁负债。现值与实际利率法：负债按尚未支付付款额的现值计量，未舍入时每期利息 = 期初余额 × 每期利率，付款先冲利息再减本金。每期余额按剩余付款的现值舍入、利息由余额变动推出，与该乘积至多差一分，舍入误差不累积，最后一期不倒挤。${outOfScope.zh}`,
  en: `Accounting principles: leases go on the balance sheet as a right-of-use asset and a lease liability. Present value and the effective interest method: the liability is the present value of the unpaid payments; before rounding, interest is the opening balance times the period rate. Each balance is the rounded present value of the payments left and interest follows from the change, within a cent of that product, so rounding never builds up and the last period needs no plug. ${outOfScope.en}`,
};
/** Case 4's principles, with no schedule to speak of (D1047 AC5). */
const nothingUnpaidPrinciples = {
  zh: `会计原理：租赁上表——承租人确认使用权资产与租赁负债。负债按尚未支付付款额的现值计量；开始日已付清的付款直接计入使用权资产，所以全部在开始日付清时没有负债。${outOfScope.zh}`,
  en: `Accounting principles: leases go on the balance sheet as a right-of-use asset and a lease liability. The liability is the present value of the unpaid payments; a payment made at commencement goes straight into the asset, so when every payment is made then there is no liability. ${outOfScope.en}`,
};

/**
 * FAMA-32 (D1047): the demo interpretation of a lessee's lease, quoting the context's own figures
 * and stating only what they show. With no unpaid payment it never speaks of interest.
 */
export function demoLeaseLiability({
  inputs,
  result,
}: Pick<LeaseLiabilityContext, "inputs" | "result">): Script {
  const unpaid = result.scheduleRows > 0;
  const filled = (language: DemoLanguage) =>
    unpaid
      ? liabilitySentence(language, inputs, result) +
        assetSentence(language, inputs, result) +
        interestSentence(language, inputs, result)
      : nothingUnpaidSentence(language, result);
  const shown = unpaid ? principles : nothingUnpaidPrinciples;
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
