import type { ProfitAppropriationContext } from "@erp/core/application";
import {
  profitAppropriationAnswerClaims,
  profitAppropriationClaims,
} from "@erp/core/contracts/profit-appropriation";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<ProfitAppropriationContext["result"], { status: "value" }>;

/** The loss made good first, only when one is (D1145 ③), then the base ("130000.00"). */
function baseClause(language: DemoLanguage, figures: Figures) {
  const { lossRecovered, appropriationBase } = figures;
  const recovered = profitAppropriationClaims(figures).lossRecovered;
  if (language === "zh")
    return recovered
      ? `本年净利润先弥补以前年度亏损 ${lossRecovered} 元，余下的提取基数为 ${appropriationBase} 元`
      : `提取基数为 ${appropriationBase} 元`;
  return recovered
    ? `The net profit first makes good ${lossRecovered} of losses brought forward, leaving an appropriation base of ${appropriationBase}`
    : `The appropriation base is ${appropriationBase}`;
}

/**
 * The two reserves, in order only when both are drawn (AUDIT-05, D1152, FA10-2): a reserve that
 * is 0.00 is said not to be drawn, and no order is named.
 */
function reservesClause(language: DemoLanguage, figures: Figures) {
  const { statutoryReserve: statutory, discretionaryReserve: discretionary } = figures;
  const { reservesDrawn } = profitAppropriationAnswerClaims(figures);
  const clauses = {
    zh: {
      both: `先提取法定盈余公积 ${statutory} 元，再提取任意盈余公积 ${discretionary} 元。`,
      statutoryOnly: `提取法定盈余公积 ${statutory} 元，未提取任意盈余公积。`,
      discretionaryOnly: `未提取法定盈余公积，提取任意盈余公积 ${discretionary} 元。`,
      none: "本年未提取盈余公积。",
    },
    en: {
      both: `the statutory surplus reserve of ${statutory} is drawn first, then the discretionary surplus reserve of ${discretionary}. `,
      statutoryOnly: `the statutory surplus reserve of ${statutory} is drawn, and no discretionary surplus reserve. `,
      discretionaryOnly: `no statutory surplus reserve is drawn; the discretionary surplus reserve is ${discretionary}. `,
      none: "no surplus reserve is drawn this year. ",
    },
  };
  return clauses[language][reservesDrawn];
}

function reservesSentence(language: DemoLanguage, figures: Figures) {
  const separator = language === "zh" ? "；" : "; ";
  return baseClause(language, figures) + separator + reservesClause(language, figures);
}

/** The statutory reserve against its cap: capped by it, or exactly filling it (AUDIT-10, D1159). */
function capSentence(language: DemoLanguage, figures: Figures) {
  if (figures.statutoryCapped)
    return language === "zh"
      ? `法定盈余公积已达累计上限，本年只能再提取 ${figures.statutoryRoom} 元。`
      : `The statutory reserve has reached its cap: only ${figures.statutoryRoom} could be drawn this year. `;
  if (profitAppropriationClaims(figures).statutoryReachesCap)
    return language === "zh"
      ? "法定盈余公积本年提取后恰好达到累计上限；只要余额仍达到上限，以后年度可不再提取。"
      : "This year's statutory reserve exactly reaches its cap; while it remains at the cap, none need be drawn in later years. ";
  return "";
}

/** Only when a limit, not a rate, set a reserve, or the reserve exactly fills its cap. */
function limitSentences(language: DemoLanguage, figures: Figures) {
  const capped = capSentence(language, figures);
  const limited = figures.discretionaryLimited
    ? language === "zh"
      ? "任意盈余公积只能在法定提取后的余额内提取。"
      : "The discretionary reserve is limited to what the statutory reserve left of the base. "
    : "";
  return capped + limited;
}

/**
 * What the investors may receive and what is left; a negative amount is an unrecovered loss. The
 * dividend is named only when one is declared (AUDIT-05, D1152, FA10-4).
 */
function investorsSentence(language: DemoLanguage, figures: Figures) {
  const { availableToInvestors, dividends, endingRetained } = figures;
  if (profitAppropriationClaims(figures).unrecoveredLoss)
    return language === "zh"
      ? `可供投资者分配的利润为 ${availableToInvestors} 元：这是尚有未弥补的亏损，不是超额提取公积；期末未分配利润为 ${endingRetained} 元。`
      : `The profit available to investors is ${availableToInvestors}: a loss not yet made good, not an excess appropriation; ending retained earnings are ${endingRetained}.`;
  if (profitAppropriationAnswerClaims(figures).dividendsDeclared === "none")
    return language === "zh"
      ? `可供投资者分配的利润为 ${availableToInvestors} 元；本年未宣告现金股利，期末未分配利润等于可供投资者分配的利润 ${endingRetained} 元。`
      : `The profit available to investors is ${availableToInvestors}; no cash dividend is declared, so ending retained earnings equal the profit available, ${endingRetained}.`;
  return language === "zh"
    ? `可供投资者分配的利润为 ${availableToInvestors} 元，宣告现金股利 ${dividends} 元后，期末未分配利润为 ${endingRetained} 元。`
    : `The profit available to investors is ${availableToInvestors}; after a cash dividend of ${dividends}, ending retained earnings are ${endingRetained}.`;
}

/**
 * FAMA-25 (D994): the demo interpretation of a profit appropriation, quoting the context's own
 * figures and stating only what they show. An invalid result has no figures: only the general
 * text is given.
 */
export function demoProfitAppropriation({
  result,
}: Pick<ProfitAppropriationContext, "result">): Script {
  const value = result.status === "value" ? result : undefined;
  const filled = (language: DemoLanguage) =>
    value
      ? reservesSentence(language, value) +
        limitSentences(language, value) +
        investorsSentence(language, value)
      : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles:
        "会计原理：弥补亏损在先，本年利润先抵减以前年度亏损，余额才是提取基数。法定与任意盈余公积按顺序从基数中提取，法定盈余公积累计达到注册资本的一定比例后可不再提取。未分配利润是向投资者分配后留在企业的部分。比例都是用户输入，中国公司法的 10% 与 50% 只作默认参考；美国准则没有法定公积。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`.trimEnd(),
      principles:
        "Accounting principles: losses brought forward are made good first; only what is left of the year's profit is the appropriation base. The statutory and discretionary surplus reserves are drawn from it in that order, and the statutory reserve may stop once it reaches a share of registered capital. Retained earnings are what stays in the company after the distribution to investors. The rates are the user's inputs; the 10% and 50% of Chinese company law are only a default reference, and US GAAP has no statutory reserve.",
    },
  };
}
