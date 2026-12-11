import type { BondPayableContext } from "@erp/core/application";
import { bondPayableClaims } from "@erp/core/contracts/bond-payable";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = BondPayableContext["result"];
type Figures = Extract<Result, { status: "ok" }>;
type Refusal = Extract<Result, { status: "invalid" }>;
type Inputs = BondPayableContext["inputs"];

const negative = (amount: string) => amount.startsWith("-");
const unsigned = (amount: string) => (negative(amount) ? amount.slice(1) : amount);
/** A shown amount worth zero: the result's amounts have two places. */
const isZero = (amount: string) => unsigned(amount) === "0.00";

/** E = 0 (an ordinary bond, FA-15's mirror), E < 0 (the split fails) or too much share capital. */
function refusalSentence(language: DemoLanguage, result: Refusal, inputs: Inputs) {
  const { liabilityComponent: L, equityComponent: E, carryingAtConversion: Bc } = result;
  const P = inputs.proceeds;
  const zh = language === "zh";
  if (result.reason === "share_capital_exceeds")
    return zh
      ? `股本面值 ${inputs.shareCapital} 元高于转股时摊余成本 ${Bc} 元与权益成分 ${E} 元之和，资本公积会为负，本页不计算转股。请调整股本面值。`
      : `Share capital ${inputs.shareCapital} exceeds the carrying amount at conversion ${Bc} plus the equity component ${E}, so the capital reserve would be negative and no conversion is calculated. Adjust the share capital.`;
  if (bondPayableClaims(result).equity === "zero")
    return zh
      ? `负债成分 ${L} 元等于发行价款 ${P} 元，没有权益成分：这相当于不附转换权的普通债券，与 FA-15 互为镜像。`
      : `The liability component ${L} equals the proceeds ${P}, so there is no equity component: this is an ordinary bond without the conversion right, the mirror of FA-15.`;
  return zh
    ? `发行价款 ${P} 元低于负债成分 ${L} 元，拆分不成立。请检查市场利率（是否为不附转换权的类似债券的利率）、票面利率、期数与发行价款。`
    : `The proceeds ${P} are below the liability component ${L}, so the split fails. Check the market rate (that of a similar bond without the conversion right), the coupon rate, the periods and the proceeds.`;
}

/** The split: the liability at the market rate, the equity as the rest, the adjustment's side. */
function splitSentence(language: DemoLanguage, figures: Figures, inputs: Inputs) {
  const { liabilityComponent: L, equityComponent: E, interestAdjustment: adj } = figures;
  const rate = figures.marketRatePercent;
  const { interestAdjustment: adjSide } = bondPayableClaims(figures);
  if (language === "zh") {
    const side = {
      none: "负债成分等于面值，没有利息调整。",
      credit: `负债成分高于面值，初始利息调整 ${unsigned(adj)} 元在贷方。`,
      debit: `初始利息调整 ${adj} 元在借方。`,
    }[adjSide];
    return `负债成分 ${L} 元：票面利息与面值按市场利率 ${rate}% 折现，市场利率取不附转换权的类似债券。发行价款 ${inputs.proceeds} 元减负债成分，得到权益成分 ${E} 元，记入其他权益工具。${side}`;
  }
  const side = {
    none: "No interest adjustment. ",
    credit: `The liability is above the face: the adjustment ${unsigned(adj)} is a credit. `,
    debit: `The adjustment ${adj} is a debit. `,
  }[adjSide];
  return `Liability component ${L}: coupons and face discounted at the market rate ${rate}% of a similar bond without the conversion right. Proceeds ${inputs.proceeds} less it give the equity component ${E}. ${side}`;
}

/**
 * Period 1 of the excerpt: the expense at the market rate, the coupon and the amortisation; with no
 * initial adjustment (`bondPayableClaims`, FA19-3) nothing is amortised.
 */
function interestSentence(language: DemoLanguage, figures: Figures) {
  const first = figures.scheduleExcerpt[0];
  if (!first) return "";
  const { interestExpense: expense, coupon, amortisation } = first;
  const zh = language === "zh";
  if (isZero(expense) && isZero(coupon))
    return zh
      ? "第 1 期利息费用与票面利息都为 0，所以没有利息分录。"
      : "In period 1 both the interest expense and the coupon are 0, so there is no interest entry. ";
  const none = bondPayableClaims(figures).interestAdjustment === "none";
  if (zh) {
    const amortised = none
      ? "；没有利息调整，不需摊销。"
      : `，差额 ${unsigned(amortisation)} 元摊销利息调整。`;
    return `利息费用按期初摊余成本 × 市场利率，不是票面利率：第 1 期利息费用 ${expense} 元，票面利息 ${coupon} 元${amortised}摊余成本舍入到分，利息费用 = 舍入后的期末 − 期初 + 票面利息，不用显示的期初直接乘市场利率。`;
  }
  const amortised = none
    ? "there is no interest adjustment to amortise"
    : `the ${unsigned(amortisation)} difference amortises the adjustment`;
  return `Expense = rounded closing − opening + coupon at the market rate, not the coupon rate, and not the shown opening × rate: period 1 expense ${expense}, coupon ${coupon}; ${amortised}. `;
}

/**
 * The conversion: the remaining adjustment carried out on the side opposite its balance, share
 * capital and the capital reserve.
 */
function conversionSentence(language: DemoLanguage, figures: Figures) {
  const { conversionPeriod: c, carryingAtConversion: Bc, equityComponent: E } = figures;
  const { interestAdjustmentAtConversion: rem, shareCapital: S, capitalReserve: reserve } = figures;
  const total = figures.totalInterestExpense;
  const balance = bondPayableClaims(figures).interestAdjustmentAtConversion;
  if (language === "zh") {
    const left = {
      none: "转股时无剩余利息调整",
      credit: `转股时借记剩余利息调整 ${unsigned(rem)} 元`,
      debit: `转股时贷记剩余利息调整 ${rem} 元`,
    }[balance];
    return `第 ${c} 期末转股，摊余成本 ${Bc} 元：结转面值，${left}，权益成分 ${E} 元一并结转；贷记股本 ${S} 元，其余 ${reserve} 元计入资本公积—股本溢价。至转股的利息费用合计 ${total} 元。`;
  }
  const left = {
    none: "no interest adjustment remains at conversion",
    credit: `the remaining interest adjustment ${unsigned(rem)} is debited`,
    debit: `the remaining interest adjustment ${rem} is credited`,
  }[balance];
  return `Converted at the end of period ${c} at carrying amount ${Bc}: the face is derecognised, ${left}, the equity ${E} goes too; share capital ${S}, the rest ${reserve} to capital reserve. Interest to conversion: ${total}.`;
}

const principles = {
  zh: {
    mirror: "不附转换权的普通应付债券就是权益成分为 0 的情形，与 FA-15 互为镜像。",
    rest: "会计原理：发行方先确认负债成分，余额才是权益成分。利息费用按实际利率而不是票面利率确认。转股后转换权已行使，权益成分随负债成分一起结转为股本和资本公积。本页不考虑发行费用，也不记账。",
  },
  en: {
    mirror: " An ordinary bond payable is the zero-equity case, the mirror of FA-15.",
    rest: "Accounting principles: the liability component comes first; the rest is equity. Interest expense is at the effective rate, not the coupon rate. On conversion the right is exercised, so the equity goes with the liability into share capital and capital reserve. No issue costs; nothing is posted.",
  },
};
/** The FA-15 mirror applies to a split that holds and to E = 0, never to a failed split. */
function principlesFor(language: DemoLanguage, result: Result) {
  const mirrored =
    result.status === "ok" ||
    (result.reason === "equity_not_positive" && bondPayableClaims(result).equity === "zero");
  const { mirror, rest } = principles[language];
  if (!mirrored) return rest;
  return language === "zh" ? rest.replace("会计原理：", `会计原理：${mirror}`) : rest + mirror;
}

/**
 * FAMA-37 (D1077): the demo interpretation of a convertible bond from the issuer's side, quoting
 * only the context's own figures; schedule rows beyond the excerpt are never described.
 */
export function demoBondPayable({
  inputs,
  result,
}: Pick<BondPayableContext, "inputs" | "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "invalid"
      ? refusalSentence(language, result, inputs)
      : splitSentence(language, result, inputs) +
        interestSentence(language, result) +
        conversionSentence(language, result);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: principlesFor("zh", result),
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: principlesFor("en", result),
    },
  };
}
