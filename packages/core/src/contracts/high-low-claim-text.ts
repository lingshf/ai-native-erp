import type { HighLowClaims, SignClaim } from "./high-low-claims.ts";

// FAMA-51 (D1166 ③, S63 rule 31): the words for each claim value, in Chinese and English. The
// page's notes, the demo answer and the Copilot instruction all take their sentences from here,
// chosen only by `result.claims`, so the three surfaces cannot say different things. When both b
// and a are exactly zero (case 16) one combined sentence replaces the two. A fixed `zero` beside
// a negative b cannot happen (a = yH − b·xH > 0 then), so it has no words of its own.

export type ClaimLanguage = "zh" | "en";
/** The shown figures a claim may quote, already formatted for the language. */
export interface ClaimFigures {
  readonly variableRate: string;
  readonly fixedCost: string;
  readonly lowActivity: string;
  readonly highActivity: string;
}
type Words = (figures: ClaimFigures) => string;
type Table<Value extends string> = Record<Value, Words>;
interface Language {
  readonly extremes: Table<HighLowClaims["extremes"]>;
  readonly variable: Table<SignClaim>;
  readonly fixed: Table<SignClaim>;
  readonly bothZero: string;
  /** No forecast is entered: nothing is said about one. */
  readonly prediction: Record<HighLowClaims["prediction"], Words | null>;
}
const say = (text: string) => () => text;

const zh: Language = {
  extremes: {
    same: say("业务量最高、最低的两期也是成本最高、最低的两期。"),
    different: say("高低点按业务量选取；成本最高或最低的一期不是业务量最高或最低的一期，不用它。"),
  },
  variable: {
    positive: ({ variableRate }) => `业务量每增加一单位，成本增加 ${variableRate}。`,
    positiveRoundsToZero: say(
      "业务量每增加一单位，成本略有增加，不足 0.00005 元，按四位小数显示为 0.0000。",
    ),
    zero: say(
      "高低两期成本相同，按这两期看成本不随业务量变动；这与混合成本的假定不符，应检查数据。",
    ),
    negativeRoundsToZero: say(
      "业务量高的一期成本略低，b 为负但绝对值不足 0.00005，显示为 0.0000；这两期不能代表成本性态，应检查异常期。",
    ),
    negative: say("业务量高的一期成本反而低，b 为负，这两期不能代表成本性态，应检查异常期。"),
  },
  fixed: {
    positive: ({ fixedCost }) => `固定部分为 ${fixedCost}。`,
    positiveRoundsToZero: say("固定部分为正但不足 0.005 元，显示为 0.00。"),
    zero: say("固定部分恰好为 0，按这两期看是纯变动成本。"),
    negativeRoundsToZero: say(
      "固定部分为负但绝对值不足 0.005 元，显示为 0.00；它只说明这条直线在相关范围内的位置。",
    ),
    negative: say(
      "固定部分为负，在业务量为 0 附近没有经济含义，只说明这条直线在相关范围内的位置。",
    ),
  },
  bothZero: "两期成本都为 0，没有可分解的固定或变动成本，应检查数据。",
  prediction: {
    notEntered: null,
    withinRange: ({ lowActivity, highActivity }) =>
      `预测业务量在观测范围 [${lowActivity}, ${highActivity}] 内。`,
    outsideRange: ({ lowActivity, highActivity }) =>
      `预测业务量超出观测范围 [${lowActivity}, ${highActivity}]，属外推，结果仅供参考。`,
  },
};

const en: Language = {
  extremes: {
    same: say(
      "The periods of highest and lowest activity are also those of highest and lowest cost.",
    ),
    different: say(
      "The high and low points are chosen by activity; a period of highest or lowest cost that is not one of them is not used.",
    ),
  },
  variable: {
    positive: ({ variableRate }) => `Each extra unit of activity adds ${variableRate} to cost.`,
    positiveRoundsToZero: say(
      "Each extra unit of activity adds slightly to cost, less than 0.00005, so it shows as 0.0000.",
    ),
    zero: say(
      "The high and low periods cost the same, so on them cost does not vary with activity; that does not fit a mixed cost, so check the data.",
    ),
    negativeRoundsToZero: say(
      "The period of higher activity costs slightly less: b is negative but under 0.00005 in size and shows as 0.0000; these two periods cannot represent cost behaviour, so check for an unusual period.",
    ),
    negative: say(
      "The period of higher activity costs less: b is negative, so these two periods cannot represent cost behaviour; check for an unusual period.",
    ),
  },
  fixed: {
    positive: ({ fixedCost }) => `The fixed part is ${fixedCost}.`,
    positiveRoundsToZero: say("The fixed part is positive but under 0.005, so it shows as 0.00."),
    zero: say("The fixed part is exactly 0, so on these two periods the cost is purely variable."),
    negativeRoundsToZero: say(
      "The fixed part is negative but under 0.005 in size and shows as 0.00; it only places the line within the relevant range.",
    ),
    negative: say(
      "The fixed part is negative: it has no economic meaning near zero activity and only places the line within the relevant range.",
    ),
  },
  bothZero:
    "Both periods cost 0, so there is no fixed or variable cost to separate; check the data.",
  prediction: {
    notEntered: null,
    withinRange: ({ lowActivity, highActivity }) =>
      `The forecast activity is within the observed range [${lowActivity}, ${highActivity}].`,
    outsideRange: ({ lowActivity, highActivity }) =>
      `The forecast activity is outside the observed range [${lowActivity}, ${highActivity}]: this is extrapolation, so the result is only indicative.`,
  },
};

const words = { zh, en } as const;

/** Each claim's sentence in the answer's order; an empty string where nothing is said. */
export function highLowClaimText(
  language: ClaimLanguage,
  claims: HighLowClaims,
  figures: ClaimFigures,
) {
  const table = words[language];
  const bothZero = claims.variable === "zero" && claims.fixed === "zero";
  return {
    extremes: table.extremes[claims.extremes](figures),
    variable: bothZero ? table.bothZero : table.variable[claims.variable](figures),
    fixed: bothZero ? "" : table.fixed[claims.fixed](figures),
    prediction: table.prediction[claims.prediction]?.(figures) ?? "",
  };
}
