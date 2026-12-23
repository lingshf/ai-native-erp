// FA-45 (FAMA-92, D1347). 题面：某商场推行奖励积分计划，客户每消费 10 元获得 1 个积分，每个积分可在
// 以后购物时抵减 1 元。本期销售商品 100,000 元（商品单独售价 100,000 元），授予客户 10,000 个积分；商场
// 预计积分的兑换率为 95%。截至本期末，客户已兑换 4,500 个积分，商场预计将兑换的积分总数仍为 9,500 个。
// 以前期间尚未确认积分收入。
// The points' stand-alone price is 9,500, so the price of 100,000 is shared 91,324.20 / 8,675.80;
// 4,500 of 9,500 points are redeemed, so 4,109.59 is points revenue and 4,566.21 stays a contract
// liability. The PO's own data in the style of textbook examples; every expected value is a
// constant checked by an exact script (design/tasks/FAMA-92-evidence), never computed by the
// system under test.
import type {
  CustomerLoyaltyPointsContrast,
  CustomerLoyaltyPointsExpectation,
  CustomerLoyaltyPointsIssueCase,
  CustomerLoyaltyPointsSampleClaims,
  CustomerLoyaltyPointsSampleInputs,
  CustomerLoyaltyPointsScenario,
} from "./customer-loyalty-points-types.ts";

export const fa45Inputs = {
  contractPrice: "100000.00",
  goodsStandalonePrice: "100000.00",
  pointsGranted: "10000",
  pointValue: "1.00",
  expectedRedemptionRate: "95.00",
  pointsRedeemed: "4500",
  expectedTotalRedemption: "9500",
  priorPointsRevenue: "0.00",
} as const satisfies CustomerLoyaltyPointsSampleInputs;

export type Fa45Change = Partial<CustomerLoyaltyPointsSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa45(change: Fa45Change): CustomerLoyaltyPointsSampleInputs {
  return { ...fa45Inputs, ...change };
}

/** Sp and S: the points' stand-alone price and the two prices' total. */
export type Fa45Standalone = readonly [string, string];
/** G and A, then the goods' and the points' ratios. */
export type Fa45Allocation = readonly [string, string, string, string];
/** C, I and L: the cumulative and current points revenue and the contract liability. */
export type Fa45Revenue = readonly [string, string, string];
/** The two claims: the allocation, then the redemption. */
export type Fa45Claims = readonly [
  CustomerLoyaltyPointsSampleClaims["allocation"],
  CustomerLoyaltyPointsSampleClaims["redemption"],
];

/** A result from its four groups of figures, in the results' order. */
export function fa45Expectation(
  [pointsStandalonePrice, standaloneTotal]: Fa45Standalone,
  [goodsAllocated, pointsAllocated, goods, points]: Fa45Allocation,
  [cumulativeRevenue, currentRevenue, contractLiability]: Fa45Revenue,
  [allocation, redemption]: Fa45Claims,
): CustomerLoyaltyPointsExpectation {
  return {
    status: "calculated",
    pointsStandalonePrice,
    standaloneTotal,
    goodsAllocated,
    pointsAllocated,
    ratios: { goods, points },
    cumulativeRevenue,
    currentRevenue,
    contractLiability,
    claims: { allocation, redemption },
  };
}

/** One contrast: the change and its expected result. */
export function fa45Contrast(
  change: Fa45Change,
  ...figures: [Fa45Standalone, Fa45Allocation, Fa45Revenue, Fa45Claims]
): CustomerLoyaltyPointsContrast {
  return { inputs: withFa45(change), expected: fa45Expectation(...figures) };
}

/** The sample's Sp and S, shared by every contrast but r1, r2, u and w. */
export const fa45Standalone: Fa45Standalone = ["9500.00", "109500.00"];
/** The sample's allocation at P = 100,000. */
export const fa45Allocation: Fa45Allocation = ["91324.20", "8675.80", "91.32", "8.68"];

export const fa45CustomerLoyaltyPoints: CustomerLoyaltyPointsScenario = {
  id: "FA-45",
  title: "奖励积分 / Customer loyalty points",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["收入"] }],
  ...fa45Contrast(
    {},
    fa45Standalone,
    fa45Allocation,
    ["4109.59", "4109.59", "4566.21"],
    ["discounted", "partial"],
  ),
};

/** Cases n1–n10: every issue they raise, in Tab order. */
export const fa45FieldErrors: readonly CustomerLoyaltyPointsIssueCase[] = [
  { inputs: withFa45({ contractPrice: "" }), issues: ["contractPrice required"] },
  { inputs: withFa45({ goodsStandalonePrice: "   " }), issues: ["goodsStandalonePrice required"] },
  { inputs: withFa45({ pointsGranted: "10000.5" }), issues: ["pointsGranted invalid"] },
  { inputs: withFa45({ pointValue: "-0" }), issues: ["pointValue invalid"] },
  {
    inputs: withFa45({ expectedRedemptionRate: "1e3" }),
    issues: ["expectedRedemptionRate invalid"],
  },
  { inputs: withFa45({ contractPrice: "1".repeat(21) }), issues: ["contractPrice invalid"] },
  {
    inputs: withFa45({ expectedRedemptionRate: "100.01" }),
    issues: ["expectedRedemptionRate out_of_range"],
  },
  {
    inputs: withFa45({ expectedTotalRedemption: "0" }),
    issues: ["expectedTotalRedemption out_of_range"],
  },
  { inputs: withFa45({ pointsGranted: "10000000" }), issues: ["pointsGranted out_of_range"] },
  { inputs: withFa45({ pointValue: "0" }), issues: ["pointValue out_of_range"] },
];

/** Cases x1, x2, x3, x3″, q′, x1+x2 and x2+x3: the whole-set rules, the first broken one alone. */
export const fa45RuleBreaks: readonly CustomerLoyaltyPointsIssueCase[] = [
  { inputs: withFa45({ expectedTotalRedemption: "10001" }), issues: ["expected_exceeds_granted"] },
  { inputs: withFa45({ pointsRedeemed: "9501" }), issues: ["redeemed_exceeds_expected"] },
  // Q equals the shown C, 4,109.59, yet exceeds the exact C, 4,109.589…
  { inputs: withFa45({ priorPointsRevenue: "4109.59" }), issues: ["prior_exceeds_cumulative"] },
  {
    inputs: withFa45({ pointsRedeemed: "0", priorPointsRevenue: "0.01" }),
    issues: ["prior_exceeds_cumulative"],
  },
  {
    inputs: withFa45({ contractPrice: "109500.00", priorPointsRevenue: "4500.01" }),
    issues: ["prior_exceeds_cumulative"],
  },
  {
    inputs: withFa45({ expectedTotalRedemption: "10001", pointsRedeemed: "10002" }),
    issues: ["expected_exceeds_granted"],
  },
  {
    inputs: withFa45({ pointsRedeemed: "9501", priorPointsRevenue: "999999.00" }),
    issues: ["redeemed_exceeds_expected"],
  },
];
