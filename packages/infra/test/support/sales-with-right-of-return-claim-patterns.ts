import type { SalesWithRightOfReturnContextResult } from "@erp/core/application";

// FAMA-94 (D1352, S63 rule 31): one pattern per value of each of FA-46's two claims, matching
// Chinese and English by a whole sentence (#947: never words the teaching paragraph also holds),
// written here from the task book's 渲染清单 rather than taken from
// sales-with-right-of-return-claim-text.ts so the tests check the words independently. {n} is an
// amount, a rate or a count of units, never signed; the instruction quotes figures unformatted,
// the demo answer grouped.
const amount = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", amount), "u");

export const reestimatePatterns = {
  lower: pattern(
    "资产负债表日退货率由 {n}% 下调为 {n}%：应付退货款减少 {n}，增加收入；应收退货成本减少 {n}，增加成本。|The rate is revised down from {n}% to {n}%: the refund liability and return asset drop by {n} and {n}, added to revenue and cost\\.",
  ),
  unchanged: pattern(
    "资产负债表日退货率仍为 {n}%：应付退货款 {n} 与应收退货成本 {n} 不作调整。|The rate stays at {n}%: the refund liability {n} and return asset {n} are unchanged\\.",
  ),
  higher: pattern(
    "资产负债表日退货率由 {n}% 上调为 {n}%：应付退货款增加 {n}，冲减收入；应收退货成本增加 {n}，冲减成本。|The rate is revised up from {n}% to {n}%: the refund liability and return asset grow by {n} and {n}, taken off revenue and cost\\.",
  ),
} as const;

export const settlementPatterns = {
  fewer: pattern(
    "实际退货 {n} 件，少于按 {n}% 预计的数量：退还价款 {n}，应付退货款余下的 {n} 确认为收入；收回商品成本 {n}，应收退货成本余下的 {n} 结转为成本。|Fewer than expected at {n}% came back: after refunds of {n}, the remaining liability {n} becomes revenue; after goods back at cost {n}, the remaining asset {n} becomes cost\\.",
  ),
  asExpected: pattern(
    "实际退货 {n} 件，与按 {n}% 预计的数量相同：应付退货款 {n} 正好用于退还价款，应收退货成本 {n} 正好转为收回的商品，收入与成本不再调整。|As many as expected at {n}% came back: the liability {n} covers the refunds and the asset {n} becomes the goods taken back; no further change\\.",
  ),
  more: pattern(
    "实际退货 {n} 件，多于按 {n}% 预计的数量：退还价款 {n} 超过应付退货款 {n}，差额 {n} 冲减收入；收回商品成本 {n} 超过应收退货成本 {n}，差额 {n} 冲减成本。|More than expected at {n}% came back: refunds of {n} exceed the liability {n} by {n}, taken off revenue; goods back at cost {n} exceed the asset {n} by {n}, taken off cost\\.",
  ),
} as const;

const others = <T>(all: Record<string, T>, said: T) =>
  Object.values(all).filter((other) => other !== said);

/** The sentences to say for `result`, and every other one not to. */
export function claimExpectations({ claims }: SalesWithRightOfReturnContextResult) {
  const reestimate = reestimatePatterns[claims.reestimate];
  const settlement = settlementPatterns[claims.settlement];
  return {
    said: [reestimate, settlement],
    unsaid: [...others(reestimatePatterns, reestimate), ...others(settlementPatterns, settlement)],
  };
}
