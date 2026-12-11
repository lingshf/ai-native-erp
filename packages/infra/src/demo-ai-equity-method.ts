import type { EquityMethodContext } from "@erp/core/application";
import { equityMethodClaims } from "@erp/core/contracts/equity-method";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<EquityMethodContext["result"], { status: "ok" }>;

/**
 * The cost against the share of the fair value. The `none` branch names neither a bargain gain nor
 * goodwill, since there is no difference to adjust (D1042).
 */
function acquisitionSentence(language: DemoLanguage, figures: Figures) {
  const { shareOfFairValue: share, bargainGain, implicitGoodwill, initialCarrying } = figures;
  const zh = language === "zh";
  if (figures.goodwillEffect === "bargain")
    return zh
      ? `应享有被投资单位可辨认净资产公允价值份额 ${share} 元，高于投资成本，差额 ${bargainGain} 元是负商誉，计入营业外收入，并调增投资成本至 ${initialCarrying} 元。`
      : `The share of fair net assets, ${share}, is above the cost: the ${bargainGain} bargain gain in non-operating income raises the cost to ${initialCarrying}. `;
  if (figures.goodwillEffect === "implicit")
    return zh
      ? `应享有份额 ${share} 元低于投资成本，差额 ${implicitGoodwill} 元是商誉，含在投资成本中，不单独确认、不调整，初始账面价值为 ${initialCarrying} 元。`
      : `The share of fair net assets, ${share}, is below the cost: the ${implicitGoodwill} is goodwill kept inside the investment cost, not adjusted; the carrying amount starts at ${initialCarrying}. `;
  return zh
    ? `应享有份额 ${share} 元恰好等于投资成本，初始账面价值为 ${initialCarrying} 元，无需调整。`
    : `The share of fair net assets, ${share}, equals the cost, so the initial carrying amount is ${initialCarrying} with nothing to adjust. `;
}

/** What the OCI share does to the carrying amount, by its sign. */
function ociEffect(language: DemoLanguage, ociShare: string) {
  const zh = language === "zh";
  if (ociShare.startsWith("-")) return zh ? "调减" : "reduces it";
  if (ociShare === "0.00") return zh ? "不改变" : "leaves it unchanged";
  return zh ? "调增" : "adds to it";
}

/** What the dividend share does to the carrying amount; with none (D1160) it says so. */
function dividendClause(language: DemoLanguage, figures: Figures) {
  const { dividendShare } = figures;
  const zh = language === "zh";
  if (!equityMethodClaims(figures).hasDividendShare)
    return zh
      ? "本期没有现金股利份额，账面价值不因股利冲减；"
      : "there is no dividend share this period, so no dividend reduces the carrying amount; ";
  return zh
    ? `现金股利份额 ${dividendShare} 元冲减账面价值，而不是确认收益；`
    : `the dividend share of ${dividendShare} reduces the carrying amount rather than being income; `;
}

/** OCI, then dividends, then the net income, to the ending carrying amount. */
function carryingSentence(language: DemoLanguage, figures: Figures) {
  const { ociShare, recognizedIncome, endingCarrying } = figures;
  const effect = ociEffect(language, ociShare);
  const dividend = dividendClause(language, figures);
  return language === "zh"
    ? `其他综合收益份额 ${ociShare} 元${effect}长期股权投资账面价值；${dividend}确认投资收益 ${recognizedIncome} 元后，期末账面价值为 ${endingCarrying} 元。`
    : `The OCI share of ${ociShare} ${effect}; ${dividend}with ${recognizedIncome} of investment income it ends at ${endingCarrying}. `;
}

/** The loss beyond a zero carrying amount, kept in a memorandum; empty when there is none. */
function excessLossSentence(language: DemoLanguage, figures: Figures) {
  if (!equityMethodClaims(figures).lossUnrecognized) return "";
  const { unrecognizedLoss } = figures;
  return language === "zh"
    ? `亏损以账面价值减记至零为限，超出的 ${unrecognizedLoss} 元不入账，只备查登记。`
    : `The loss is recognised only down to zero; the remaining ${unrecognizedLoss} is memorandum only. `;
}

/** The year's profit impact against the cost method. */
function impactSentence(language: DemoLanguage, { profitImpact, costMethod }: Figures) {
  return language === "zh"
    ? `本年损益影响 ${profitImpact} 元；若按成本法，账面价值仍为 ${costMethod.carrying} 元，投资收益为 ${costMethod.investmentIncome} 元。`
    : `The profit impact is ${profitImpact}; the cost method would keep ${costMethod.carrying} with ${costMethod.investmentIncome} of income.`;
}

/**
 * FAMA-30 (D1042): the demo interpretation of the equity method, quoting the context's own
 * figures and stating only what they show. An invalid result is refused before the model; here it
 * gets the general text only.
 */
export function demoEquityMethod({ result }: Pick<EquityMethodContext, "result">): Script {
  const figures = result.status === "ok" ? result : undefined;
  const filled = (language: DemoLanguage) =>
    figures
      ? acquisitionSentence(language, figures) +
        carryingSentence(language, figures) +
        excessLossSentence(language, figures) +
        impactSentence(language, figures)
      : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles:
        "会计原理：持股 20 %–50 % 通常对被投资单位有重大影响，用权益法核算：投资随被投资单位净资产的变动而调整。成本法只在宣告股利时确认收益，用于对子公司（控制）的投资。权益法下利润已按份额确认，现金股利只是把已确认的份额收回，所以冲减账面价值。超额亏损以账面价值减记至零为限，超出部分备查登记，以后盈利先弥补。FA-13 合并报表会在工作底稿上把成本法调整为权益法。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`.trimEnd(),
      principles:
        "Accounting principles: a 20 %–50 % holding usually gives significant influence, so the equity method follows the investee's net assets. The cost method, for subsidiaries (control), books income only on dividends. Under the equity method the profit share is already income, so a dividend returns part of it and reduces the carrying amount. Excess losses stay in a memorandum and offset later profits first. FA-13's consolidation adjusts the cost method to the equity method.",
    },
  };
}
