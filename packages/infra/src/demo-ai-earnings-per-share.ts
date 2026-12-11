import { type EarningsPerShareContext, earningsPerShareClaims } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Claims = ReturnType<typeof earningsPerShareClaims>;

const list = (language: DemoLanguage, ids: readonly string[]) =>
  ids.join(language === "zh" ? "、" : " and ");
/** "is" or "are" after an English list of ids. */
const be = (ids: readonly string[]) => (ids.length > 1 ? "are" : "is");

/** Basic EPS and its weighted shares. */
function basicSentence(language: DemoLanguage, { basic, weightedShares }: Claims) {
  return language === "zh"
    ? `加权平均股数 ${weightedShares}，基本每股收益 ${basic} 元。`
    : `Basic EPS is ${basic} on ${weightedShares} weighted average shares. `;
}

/** Which options enter the trials and which are left out, only from the gate's lists. */
function optionsSentence(language: DemoLanguage, { entering, outOfMoney }: Claims) {
  const zh = language === "zh";
  const enter = entering.length
    ? zh
      ? `${list(language, entering)} 的平均市价高于行权价，进入试加。`
      : `${list(language, entering)} ${entering.length > 1 ? "enter" : "enters"} the trials: the average price is above the exercise price. `
    : "";
  const out = outOfMoney.length
    ? zh
      ? `${list(language, outOfMoney)} 的平均市价不高于行权价，不参与计算。`
      : `${list(language, outOfMoney)} ${be(outOfMoney)} left out of the calculation: the average price is not above the exercise price. `
    : "";
  return enter + out;
}

/** Each included item with the EPS after it, then those with no effect, then the antidilutive. */
function trialsSentence(language: DemoLanguage, { included, noEffect, antidilutive }: Claims) {
  const zh = language === "zh";
  const kept = included
    .map(({ id, epsAfter }) =>
      zh
        ? `加入 ${id} 后每股收益降到 ${epsAfter} 元，${id} 有稀释性，纳入。`
        : `Including ${id} lowers EPS to ${epsAfter}; ${id} is dilutive. `,
    )
    .join("");
  const each = (ids: readonly string[]) => (ids.length > 1 ? "分别加入" : "加入");
  const same = noEffect.length
    ? zh
      ? `${each(noEffect)} ${list(language, noEffect)} 后每股收益不变，无稀释性，不纳入。`
      : `Adding ${list(language, noEffect)}${noEffect.length > 1 ? " each" : ""} leaves EPS unchanged; ${list(language, noEffect)} ${be(noEffect)} not dilutive and ${be(noEffect)} excluded. `
    : "";
  const dropped = antidilutive.length
    ? zh
      ? `${each(antidilutive)} ${list(language, antidilutive)} 后每股收益上升，有反稀释性，剔除。`
      : `${list(language, antidilutive)} ${be(antidilutive)} antidilutive (EPS rises when added) and excluded. `
    : "";
  return kept + same + dropped;
}

/** Why diluted EPS equals basic: no potential shares at all (D1160), or none of them dilutive. */
function equalSentence(language: DemoLanguage, claims: Claims) {
  const { diluted, noPotentialOrdinaryShares } = claims;
  if (language === "zh")
    return noPotentialOrdinaryShares
      ? `没有期权或可转换债券，稀释每股收益等于基本每股收益 ${diluted} 元。`
      : `没有稀释性项目，稀释每股收益等于基本每股收益 ${diluted} 元。`;
  return noPotentialOrdinaryShares
    ? `There are no options or convertible bonds, so diluted EPS equals basic EPS, ${diluted}.`
    : `No item is dilutive, so diluted EPS equals basic EPS, ${diluted}.`;
}

/** Diluted EPS, compared with basic only as the gate decided. */
function dilutedSentence(language: DemoLanguage, claims: Claims) {
  const zh = language === "zh";
  const { basic, diluted } = claims;
  const loss = claims.lossAntidilutive
    ? zh
      ? "亏损时潜在普通股会减少每股亏损，所以都有反稀释性。"
      : "With a loss, potential ordinary shares reduce the loss per share, so they are antidilutive. "
    : "";
  if (claims.noneDilutive) return loss + equalSentence(language, claims);
  const lower = claims.dilutedBelowBasic
    ? zh
      ? `，低于基本每股收益 ${basic} 元`
      : `, below basic EPS ${basic}`
    : "";
  return zh ? `稀释每股收益 ${diluted} 元${lower}。` : `Diluted EPS is ${diluted}${lower}.`;
}

const principles = {
  zh: "会计原理：基本每股收益 = 归属普通股的净利润 ÷ 加权平均股数，股数按在外月数加权。稀释时按增量每股收益从小到大逐项试加，只有使每股收益严格下降的才纳入。本页只计算，不记账。",
  en: "Accounting principles: basic EPS is profit for ordinary shareholders over the weighted average shares, weighted by months outstanding. Potential shares are tried from the lowest incremental EPS up and kept only when EPS strictly falls. Nothing is posted.",
};

/**
 * FAMA-46 (D1135 ⑤): the demo interpretation of FA-23. Every conditional sentence comes from
 * `earningsPerShareClaims` (S60 rule 23); nothing is decided from the figures here.
 */
export function demoEarningsPerShare({ result }: Pick<EarningsPerShareContext, "result">): Script {
  const claims = earningsPerShareClaims(result);
  const filled = (language: DemoLanguage) =>
    basicSentence(language, claims) +
    optionsSentence(language, claims) +
    trialsSentence(language, claims) +
    dilutedSentence(language, claims);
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
