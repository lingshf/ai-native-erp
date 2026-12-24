// FA-46 (FAMA-94, D1352). 题面：甲公司 11 月 1 日向乙公司销售商品 5,000 件，单位售价 500 元，单位成本
// 400 元（均不含增值税），合同约定次年 3 月 31 日前乙公司可无条件退货。甲公司根据经验预计退货率为 20%。
// 12 月 31 日，甲公司重新估计退货率为 15%。至次年 3 月 31 日退货期满，实际退货 600 件。
// At sale 500,000 is a refund liability and 400,000 a return asset, so revenue is 2,000,000 and
// cost 1,600,000; at 15% both drop by 125,000 and 100,000, added to revenue and cost; 600 units
// come back, so the 75,000 and 60,000 left become revenue and cost: 2,200,000 and 1,760,000 in
// all. The PO's own data in the style of textbook examples; every expected value is a constant
// checked by an exact script (design/tasks/FAMA-94-evidence), never computed by the system under
// test.
import type {
  SalesWithRightOfReturnContrast,
  SalesWithRightOfReturnExpectation,
  SalesWithRightOfReturnIssueCase,
  SalesWithRightOfReturnSampleClaims,
  SalesWithRightOfReturnSampleInputs,
  SalesWithRightOfReturnScenario,
} from "./sales-with-right-of-return-types.ts";

export const fa46Inputs = {
  quantitySold: "5000",
  unitPrice: "500",
  unitCost: "400",
  expectedReturnRate: "20",
  revisedReturnRate: "15",
  unitsReturned: "600",
} as const satisfies SalesWithRightOfReturnSampleInputs;

export type Fa46Change = Partial<SalesWithRightOfReturnSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa46(change: Fa46Change): SalesWithRightOfReturnSampleInputs {
  return { ...fa46Inputs, ...change };
}

/** One table row: the refund liability's (or revenue's) value, then the return asset's (or cost's). */
export type Fa46Row = readonly [string, string];
/** Table 1: recognised at sale, the balance sheet date adjustment, the balance, actual returns, left. */
export type Fa46RefundTable = readonly [Fa46Row, Fa46Row, Fa46Row, Fa46Row, Fa46Row];
/** Table 2: recognised at sale, the balance sheet date adjustment and the total; its adjustment
 * when returns end is table 1's last row, so the two tables hold 16 distinct values. */
export type Fa46RevenueTable = readonly [Fa46Row, Fa46Row, Fa46Row];
/** The two claims: the re-estimate, then the settlement. */
export type Fa46Claims = readonly [
  SalesWithRightOfReturnSampleClaims["reestimate"],
  SalesWithRightOfReturnSampleClaims["settlement"],
];

/** A result from its two tables, row by row, and its claims. */
export function fa46Expectation(
  [atSale, change, balance, returned, left]: Fa46RefundTable,
  [revenueAtSale, revenueChange, total]: Fa46RevenueTable,
  [reestimate, settlement]: Fa46Claims,
): SalesWithRightOfReturnExpectation {
  return {
    status: "calculated",
    refundLiabilityAtSale: atSale[0],
    returnAssetAtSale: atSale[1],
    refundLiabilityChange: change[0],
    returnAssetChange: change[1],
    refundLiability: balance[0],
    returnAsset: balance[1],
    refundsPaid: returned[0],
    returnedGoodsCost: returned[1],
    refundLiabilityLeft: left[0],
    returnAssetLeft: left[1],
    revenueAtSale: revenueAtSale[0],
    costAtSale: revenueAtSale[1],
    revenueChange: revenueChange[0],
    costChange: revenueChange[1],
    cumulativeRevenue: total[0],
    cumulativeCost: total[1],
    claims: { reestimate, settlement },
  };
}

/** One contrast: the change and its expected result. */
export function fa46Contrast(
  change: Fa46Change,
  ...tables: [Fa46RefundTable, Fa46RevenueTable, Fa46Claims]
): SalesWithRightOfReturnContrast {
  return { inputs: withFa46(change), expected: fa46Expectation(...tables) };
}

/** F0 / B0 at r0 = 20%, shared by every contrast but z, z2, all, r1–r3, u and w. */
export const fa46AtSale: Fa46Row = ["500000.00", "400000.00"];
/** Revenue and cost at sale at r0 = 20%, shared likewise. */
export const fa46RevenueAtSale: Fa46Row = ["2000000.00", "1600000.00"];
/** The sample's balance sheet date adjustment, 20% → 15%. */
export const fa46RateDown: Fa46Row = ["-125000.00", "-100000.00"];
/** The sample's balances F1 / B1 at r1 = 15%. */
export const fa46LowerBalance: Fa46Row = ["375000.00", "300000.00"];

export const fa46SalesWithRightOfReturn: SalesWithRightOfReturnScenario = {
  id: "FA-46",
  title: "附有销售退回条款的销售 / Sales with right of return",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["收入"] }],
  ...fa46Contrast(
    {},
    [
      fa46AtSale,
      fa46RateDown,
      fa46LowerBalance,
      ["300000.00", "240000.00"],
      ["75000.00", "60000.00"],
    ],
    [fa46RevenueAtSale, ["125000.00", "100000.00"], ["2200000.00", "1760000.00"]],
    ["lower", "fewer"],
  ),
};

/** Cases n1–n10: every issue they raise, in Tab order. */
export const fa46FieldErrors: readonly SalesWithRightOfReturnIssueCase[] = [
  { inputs: withFa46({ quantitySold: "" }), issues: ["quantitySold required"] },
  { inputs: withFa46({ unitPrice: "   " }), issues: ["unitPrice required"] },
  { inputs: withFa46({ quantitySold: "5000.5" }), issues: ["quantitySold invalid"] },
  { inputs: withFa46({ unitCost: "-0" }), issues: ["unitCost invalid"] },
  { inputs: withFa46({ expectedReturnRate: "1e3" }), issues: ["expectedReturnRate invalid"] },
  { inputs: withFa46({ unitPrice: "1".repeat(21) }), issues: ["unitPrice invalid"] },
  {
    inputs: withFa46({ revisedReturnRate: "100.01" }),
    issues: ["revisedReturnRate out_of_range"],
  },
  { inputs: withFa46({ quantitySold: "0" }), issues: ["quantitySold out_of_range"] },
  { inputs: withFa46({ unitsReturned: "100000" }), issues: ["unitsReturned out_of_range"] },
  { inputs: withFa46({ unitPrice: "0" }), issues: ["unitPrice out_of_range"] },
];

/** Cases x1, x1″ and x1‴: more units returned than sold, the one whole-set rule. */
export const fa46RuleBreaks: readonly SalesWithRightOfReturnIssueCase[] = [
  { inputs: withFa46({ unitsReturned: "5001" }), issues: ["returned_exceeds_sold"] },
  {
    inputs: withFa46({ quantitySold: "1", unitsReturned: "2" }),
    issues: ["returned_exceeds_sold"],
  },
  { inputs: withFa46({ unitsReturned: "99999" }), issues: ["returned_exceeds_sold"] },
];
