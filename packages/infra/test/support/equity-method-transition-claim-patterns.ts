import type { EquityMethodTransitionContextResult } from "@erp/core/application";

// FAMA-86 (D1331, S63 rule 31): one pattern per value of each of FA-42's two claims, matching
// Chinese and English by a whole sentence (#947: never words the teaching paragraph also holds),
// written here rather than taken from equity-method-transition-claim-text.ts so the tests check
// the words independently. {n} is unsigned (the difference and the disposal gain are quoted
// without sign); {s} is investment income, which keeps its sign: a hyphen in the instruction,
// U+2212 in the demo answer. The instruction quotes figures unformatted, the demo answer grouped.
const unsigned = String.raw`[\d,.]+`;
const signed = String.raw`[-\u2212]?[\d,.]+`;
const pattern = (source: string) =>
  new RegExp(source.replaceAll("{n}", unsigned).replaceAll("{s}", signed), "u");
const ZH_SHARE = "按剩余比例享有的取得日可辨认净资产公允价值份额";

export const initialDifferencePatterns = {
  goodwill: pattern(
    `剩余投资成本 {n} 高于${ZH_SHARE} {n}，差额 {n} 为商誉，不调整投资成本。|Remaining cost {n} is above its {n} share of fair net assets: {n} goodwill, no adjustment\\.`,
  ),
  bargain: pattern(
    `剩余投资成本 {n} 低于${ZH_SHARE} {n}，差额 {n} 调增投资成本并计入留存收益。|Remaining cost {n} is below its {n} share of fair net assets: {n} added to cost and retained earnings\\.`,
  ),
  none: pattern(
    `剩余投资成本 {n} 等于${ZH_SHARE}，不调整投资成本。|Remaining cost {n} equals its share of fair net assets: no adjustment\\.`,
  ),
} as const;

export const disposalPatterns = {
  gain: pattern(
    "处置价款 {n} 高于处置部分的账面价值 {n}，处置收益 {n}；本年投资收益合计 {s}。|Proceeds {n} exceed the {n} carrying amount sold: a {n} gain; investment income {s}\\.",
  ),
  loss: pattern(
    "处置价款 {n} 低于处置部分的账面价值 {n}，处置损失 {n}；本年投资收益合计 {s}。|Proceeds {n} are below the {n} carrying amount sold: a {n} loss; investment income {s}\\.",
  ),
  none: pattern(
    "处置价款 {n} 等于处置部分的账面价值，没有处置损益；本年投资收益合计 {s}。|Proceeds {n} equal the carrying amount sold: no gain or loss; investment income {s}\\.",
  ),
} as const;

const others = <T>(all: Record<string, T>, said: T) =>
  Object.values(all).filter((other) => other !== said);

/** The sentences to say for `result`, and every other one not to. */
export function claimExpectations({ claims }: EquityMethodTransitionContextResult) {
  const initial = initialDifferencePatterns[claims.initialDifference];
  const disposal = disposalPatterns[claims.disposal];
  return {
    said: [initial, disposal],
    unsaid: [...others(initialDifferencePatterns, initial), ...others(disposalPatterns, disposal)],
  };
}
