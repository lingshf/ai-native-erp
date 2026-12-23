import type { CustomerLoyaltyPointsContextResult } from "@erp/core/application";

// FAMA-92 (D1347, S63 rule 31): one pattern per value of each of FA-45's two claims, matching
// Chinese and English by a whole sentence (#947: never words the teaching paragraph also holds),
// written here from the task book's 渲染清单 rather than taken from
// customer-loyalty-points-claim-text.ts so the tests check the words independently. {n} is an
// amount or a count of points, never signed; the instruction quotes figures unformatted, the demo
// answer grouped.
const amount = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", amount), "u");

export const allocationPatterns = {
  discounted: pattern(
    "合同价款 {n} 低于商品与积分的单独售价之和 {n}，折扣按单独售价比例分摊：商品分得 {n}，积分分得 {n}。|The contract price {n} is below the total stand-alone price {n}, so the discount is shared in proportion: goods get {n}, points get {n}\\.",
  ),
  atStandalone: pattern(
    "合同价款 {n} 等于商品与积分的单独售价之和 {n}：商品分得 {n}，积分分得 {n}，各为其单独售价。|The contract price {n} equals the total stand-alone price {n}: goods get {n} and points get {n}, each its own stand-alone price\\.",
  ),
  premium: pattern(
    "合同价款 {n} 高于商品与积分的单独售价之和 {n}，溢价按单独售价比例分摊：商品分得 {n}，积分分得 {n}。|The contract price {n} exceeds the total stand-alone price {n}, so the premium is shared in proportion: goods get {n}, points get {n}\\.",
  ),
} as const;

export const redemptionPatterns = {
  none: pattern(
    "截至期末尚无积分兑换：本期不确认积分收入，分摊至积分的 {n} 全部留在合同负债中。|No points have been redeemed: no points revenue this period, and all {n} allocated to the points stays a contract liability\\.",
  ),
  partial: pattern(
    "按已兑换 {n} 分占预计兑换总数 {n} 分的比例确认收入：累计 {n}，本期 {n}，合同负债余额 {n}。|Revenue follows {n} redeemed of {n} expected points: {n} to date, {n} this period, and a contract liability of {n}\\.",
  ),
  complete: pattern(
    "预计兑换的积分已全部兑换：分摊至积分的 {n} 全部确认为收入，本期 {n}，合同负债余额 0\\.00。|All expected points have been redeemed: the {n} allocated to the points is all revenue, {n} this period, and the contract liability is 0\\.00\\.",
  ),
} as const;

const others = <T>(all: Record<string, T>, said: T) =>
  Object.values(all).filter((other) => other !== said);

/** The sentences to say for `result`, and every other one not to. */
export function claimExpectations({ claims }: CustomerLoyaltyPointsContextResult) {
  const allocation = allocationPatterns[claims.allocation];
  const redemption = redemptionPatterns[claims.redemption];
  return {
    said: [allocation, redemption],
    unsaid: [...others(allocationPatterns, allocation), ...others(redemptionPatterns, redemption)],
  };
}
