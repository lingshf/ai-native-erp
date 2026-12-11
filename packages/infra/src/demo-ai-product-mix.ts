import type { ProductMixContext } from "@erp/core/application";
import { type ProductMixClaims, productMixClaims } from "@erp/core/contracts/product-mix";
import { demoFitted } from "./demo-ai-list.ts";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<ProductMixContext["result"], { status: "value" }>;
/** The answer limit less the rest of the longest answer, principles included (D990). */
const planRoom: Record<DemoLanguage, number> = { zh: 420, en: 100 };
const notProducedRoom: Record<DemoLanguage, number> = { zh: 300, en: 75 };
/** The same room when the zero-margin note follows the list (AUDIT-12, D1161). */
const notProducedRoomWithNote: Record<DemoLanguage, number> = { zh: 300, en: 40 };
const listSeparator: Record<DemoLanguage, string> = { zh: "、", en: ", " };

const noneRanked = ({ products }: Figures) => products.every((product) => product.rank === null);

/**
 * The plan in rank order, or that no product has a positive unit contribution. With every ranked
 * product's demand met (`nextContributionPerHour` null), the resource limits nothing (D1158 ⑤).
 */
function rankingClause(language: DemoLanguage, figures: Figures) {
  if (noneRanked(figures))
    return language === "zh"
      ? "没有单位边际贡献为正的产品，不排序、不生产"
      : "No product has a positive unit contribution, so none is ranked or produced";
  const ranked = figures.products
    .filter((product) => product.rank !== null)
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
    .map(({ label, quantity }) => `${label} ${quantity}`);
  const plan = demoFitted(ranked, planRoom[language], listSeparator[language], language);
  if (figures.totals.nextContributionPerHour === null)
    return language === "zh"
      ? `正边际贡献的产品都按需求全部生产，产能没有限制产量，排序不改变产量：${plan}`
      : `Every product with a positive contribution is made to its full demand, so capacity limits nothing and the ranking changes no quantity: ${plan}`;
  return language === "zh"
    ? `按单位约束资源边际贡献（而非单位边际贡献）从高到低排序生产：${plan}`
    : `Ranked by contribution per hour, not by unit contribution: ${plan}`;
}

/** The plan and its profit ("22000.00", "10000.00"); the totals and idle hours are always given. */
function planSentence(language: DemoLanguage, figures: Figures) {
  const { contribution, profit, idleHours } = figures.totals;
  const ranking = rankingClause(language, figures);
  return language === "zh"
    ? `${ranking}；总边际贡献 ${contribution} 元，利润 ${profit} 元，闲置产能 ${idleHours} 小时。`
    : `${ranking}; contribution ${contribution}, profit ${profit}, idle ${idleHours} hours. `;
}

/** AUDIT-12 (D1161) MA12-2: after the not-produced sentence, what a zero unit contribution means. */
const zeroMarginSentence: Record<
  DemoLanguage,
  Record<ProductMixClaims["notPositiveMargins"], string>
> = {
  zh: {
    none: "",
    negativeOnly: "",
    zeroOnly: "这些产品的单位边际贡献恰为 0，生产与否都不改变利润。",
    both: "其中单位边际贡献恰为 0 的产品生产与否都不改变利润，为负的产品每生产一件都减少利润。",
  },
  en: {
    none: "",
    negativeOnly: "",
    zeroOnly:
      "Their unit contribution is exactly zero, so producing them would not change profit. ",
    both: "Those with a unit contribution of exactly zero would not change profit; each unit of the others would reduce it. ",
  },
};

/**
 * The products whose contribution is not positive, named after the statement (D993), then what a
 * zero contribution means; with that note the list has less room, so the widest answer still fits
 * (D990).
 */
function notProducedSentence(language: DemoLanguage, figures: Figures) {
  const labels = figures.products
    .filter((product) => product.negativeMargin)
    .map(({ label }) => label);
  if (labels.length === 0) return "";
  const note = zeroMarginSentence[language][productMixClaims(figures).notPositiveMargins];
  const room = (note ? notProducedRoomWithNote : notProducedRoom)[language];
  const named = demoFitted(labels, room, listSeparator[language], language);
  return language === "zh"
    ? `单位边际贡献不为正、不生产的产品：${named}。${note}`
    : `Not produced, as the unit contribution is not positive: ${named}. ${note}`;
}

/** The approximate next hour and what one more hour actually adds. */
function extraHourSentence(language: DemoLanguage, figures: Figures) {
  const { nextContributionPerHour: next, extraHourContribution: extra } = figures.totals;
  if (next === null && noneRanked(figures))
    return language === "zh" ? `再多一小时实际增加 ${extra} 元。` : `One more hour adds ${extra}. `;
  if (next === null)
    return language === "zh"
      ? `正边际贡献的产品需求已全部满足，再多一小时实际增加 ${extra} 元。`
      : `Every product with a positive contribution has its demand met; one more hour adds ${extra}. `;
  return language === "zh"
    ? `下一产品每小时边际贡献约 ${next} 元（近似），多一小时实际增加 ${extra} 元。`
    : `The next product earns about ${next} an hour (an approximation); one more hour actually adds ${extra}. `;
}

/** The contrast ranked by unit contribution and the signed difference ("5000.00", "-2.00"). */
function contrastSentence(language: DemoLanguage, figures: Figures) {
  const { profit, difference } = figures.byUnitContribution;
  const negative = productMixClaims(figures).rankingNotOptimal;
  if (language === "zh")
    return `按单位边际贡献排序的对照利润为 ${profit} 元，差额 ${difference} 元。${negative ? "整数产量下按资源排序不一定最优，剩余产能放不下下一件时，对照方案可能更好。" : ""}`;
  return `Ranked by unit contribution, profit is ${profit}; the difference is ${difference}.${negative ? " With whole units the ranking is not always optimal." : ""}`;
}

/**
 * FAMA-24 (D993): the demo interpretation of the product mix, quoting the context's own figures and
 * stating only what they show. An invalid result has no figures: only the general text is given.
 */
export function demoProductMix({ result }: Pick<ProductMixContext, "result">): Script {
  const value = result.status === "value" ? result : undefined;
  const filled = (language: DemoLanguage) =>
    value
      ? [planSentence, notProducedSentence, extraHourSentence, contrastSentence]
          .map((sentence) => sentence(language, value))
          .join("")
      : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles:
        "会计原理：约束资源是产能有限、限制产量的资源（如机器小时）。资源有限时，按单位约束资源边际贡献（单位边际贡献 ÷ 单位产品耗用的资源）从高到低安排生产，先满足排在前面的产品需求；固定成本不随产品组合变化，不影响排序。单位约束资源边际贡献只是产量可取小数时的连续近似；整数产量下剩余产能可能放不下下一件，应以多一小时的实际增量为准。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`.trimEnd(),
      principles:
        "Accounting principles: when a constrained resource such as machine hours caps output, produce in order of contribution per hour of it (unit contribution ÷ hours per unit), meeting the demand of higher-ranked products first; fixed costs do not change the ranking. Contribution per hour is only a continuous approximation: with whole units the hours left may not fit the next unit, so what one more hour actually adds is the measure.",
    },
  };
}
