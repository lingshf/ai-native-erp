// FA-48 (FAMA-98, D1364). 题面：甲公司 20×1 年 1 月 1 日向乙公司销售一台大型设备，当日交付，
// 乙公司取得设备控制权；合同约定乙公司于 20×2 年 12 月 31 日一次支付价款 1,210,000 元。该合同只有
// 交付设备一项履约义务。甲公司与乙公司在合同开始日单独进行融资交易时适用的年折现率为 10%。
// （金额均不含增值税；自编，仿教材例题风格。）
// The price is 1,210,000 ÷ 1.1² = 1,000,000, so 210,000 is the financing component, recognised as
// interest income of 100,000 and 110,000. Every expected value is a constant checked by an exact
// script (design/tasks/FAMA-98-evidence), never computed by the system under test.
import type {
  SignificantFinancingContrast,
  SignificantFinancingExpectation,
  SignificantFinancingIssueCase,
  SignificantFinancingSampleClaims,
  SignificantFinancingSampleInputs,
  SignificantFinancingScenario,
} from "./significant-financing-types.ts";

export const fa48Inputs = {
  timing: "deferred",
  consideration: "1210000",
  years: "2",
  discountRate: "10",
} as const satisfies SignificantFinancingSampleInputs;

export type Fa48Change = Partial<SignificantFinancingSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa48(change: Fa48Change): SignificantFinancingSampleInputs {
  return { ...fa48Inputs, ...change };
}

/** Table 1: the consideration, the transaction price and the financing component. */
export type Fa48PriceTable = readonly [string, string, string];
/** One table 2 row: opening, interest, closing. */
export type Fa48Year = readonly [string, string, string];
/** The two claims: the expedient, then the price against the consideration. */
export type Fa48Claims = readonly [
  SignificantFinancingSampleClaims["expedient"],
  SignificantFinancingSampleClaims["price"],
];

/** A result from its two tables, row by row, and its claims. */
export function fa48Expectation(
  [consideration, transactionPrice, financingComponent]: Fa48PriceTable,
  years: readonly Fa48Year[],
  [expedient, price]: Fa48Claims,
): SignificantFinancingExpectation {
  return {
    status: "calculated",
    consideration,
    transactionPrice,
    financingComponent,
    schedule: years.map(([opening, interest, closing]) => ({ opening, interest, closing })),
    claims: { expedient, price },
  };
}

/** One contrast: the change and its expected result. */
export function fa48Contrast(
  change: Fa48Change,
  ...tables: [Fa48PriceTable, readonly Fa48Year[], Fa48Claims]
): SignificantFinancingContrast {
  return { inputs: withFa48(change), expected: fa48Expectation(...tables) };
}

/** The sample's table 2, which contrast a repeats under the advance-payment headers. */
export const fa48Schedule: readonly Fa48Year[] = [
  ["1000000.00", "100000.00", "1100000.00"],
  ["1100000.00", "110000.00", "1210000.00"],
];

export const fa48SignificantFinancing: SignificantFinancingScenario = {
  id: "FA-48",
  title: "合同中存在的重大融资成分 / Significant financing component",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["收入"] }],
  ...fa48Contrast({}, ["1210000.00", "1000000.00", "210000.00"], fa48Schedule, [
    "notApplied",
    "below",
  ]),
};

/** Cases n1–n14: every issue they raise, in Tab order; n13 and n14 only reach the server. */
export const fa48FieldErrors: readonly SignificantFinancingIssueCase[] = [
  { inputs: withFa48({ consideration: "" }), issues: ["consideration required"] },
  { inputs: withFa48({ years: "   " }), issues: ["years required"] },
  { inputs: withFa48({ years: "2.5" }), issues: ["years invalid"] },
  { inputs: withFa48({ consideration: "0" }), issues: ["consideration out_of_range"] },
  { inputs: withFa48({ discountRate: "30.01" }), issues: ["discountRate out_of_range"] },
  { inputs: withFa48({ discountRate: "-0" }), issues: ["discountRate invalid"] },
  { inputs: withFa48({ consideration: "1e3" }), issues: ["consideration invalid"] },
  { inputs: withFa48({ discountRate: "10%" }), issues: ["discountRate invalid"] },
  { inputs: withFa48({ years: "11" }), issues: ["years out_of_range"] },
  { inputs: withFa48({ years: "0" }), issues: ["years out_of_range"] },
  { inputs: withFa48({ consideration: "1".repeat(21) }), issues: ["consideration invalid"] },
  { inputs: withFa48({ consideration: "1.234" }), issues: ["consideration invalid"] },
  { inputs: withFa48({ timing: "other" }), issues: ["timing invalid"] },
  { inputs: withFa48({ timing: "" }), issues: ["timing required"] },
];
