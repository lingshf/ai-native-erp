import type { SaleLeasebackContextResult } from "@erp/core/application";

// FAMA-88 (D1336, S63 rule 31): one pattern per value of each of FA-43's two claims, matching
// Chinese and English by a whole sentence (#947: never words the teaching paragraph also holds),
// written here rather than taken from sale-leaseback-claim-text.ts so the tests check the words
// independently. {n} is an amount, never signed; the instruction quotes figures unformatted, the
// demo answer grouped.
const amount = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", amount), "u");

export const pricingPatterns = {
  aboveFair: pattern(
    "转让价格 {n} 高于资产公允价值，高出的 {n} 作为出租人提供的额外融资，确认为金融负债；按市场条款计算的租回付款额现值为 {n}。|Price {n} exceeds fair value: the {n} excess is extra financing, a financial liability; market-terms lease value {n}\\.",
  ),
  belowFair: pattern(
    "转让价格 {n} 低于资产公允价值，差额 {n} 作为预付租金，计入使用权资产；按市场条款计算的租回付款额现值为 {n}。|Price {n} is below fair value: the {n} gap is prepaid rent, added to the right-of-use asset; market-terms lease value {n}\\.",
  ),
  atFair: pattern(
    "转让价格 {n} 等于资产公允价值，无需调整；租回付款额现值 {n} 即按市场条款计算的金额。|Price {n} equals fair value: no adjustment; the lease value {n} is already at market terms\\.",
  ),
  notSale: pattern(
    "转让不属于销售：继续确认该资产，账面价值 {n} 不变；收到的 {n} 确认为金融负债。|The transfer is not a sale: the asset stays at {n}; the {n} received is a financial liability\\.",
  ),
} as const;

export const gainSharePatterns = {
  mostRecognized: pattern(
    "租回部分 {n} 低于公允价值的一半，转让给出租人的权利占多数：处置利得总额 {n} 中确认 {n}，其余 {n} 属于保留部分，不确认。|Leaseback {n} is under half of fair value, so most rights pass: of the {n} gain, {n} is recognised, {n} retained\\.",
  ),
  mostDeferred: pattern(
    "租回部分 {n} 高于公允价值的一半，保留的权利占多数：处置利得总额 {n} 中只确认 {n}，其余 {n} 属于保留部分，不确认。|Leaseback {n} is over half of fair value, so most rights stay: of the {n} gain, only {n} is recognised, {n} retained\\.",
  ),
  even: pattern(
    "租回部分 {n} 恰为公允价值的一半：处置利得总额 {n} 中确认 {n}，其余 {n} 属于保留部分，不确认。|Leaseback {n} is exactly half of fair value: of the {n} gain, {n} is recognised, {n} retained\\.",
  ),
  notSale: pattern(
    "不终止确认资产，不确认使用权资产，也不确认处置利得。|No derecognition, no right-of-use asset, no gain\\.",
  ),
} as const;

const others = <T>(all: Record<string, T>, said: T) =>
  Object.values(all).filter((other) => other !== said);

/** The sentences to say for `result`, and every other one not to. */
export function claimExpectations({ claims }: SaleLeasebackContextResult) {
  const pricing = pricingPatterns[claims.pricing];
  const gainShare = gainSharePatterns[claims.gainShare];
  return {
    said: [pricing, gainShare],
    unsaid: [...others(pricingPatterns, pricing), ...others(gainSharePatterns, gainShare)],
  };
}
