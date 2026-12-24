// FA-47 (FAMA-96, D1361). 题面：甲公司 20×1 年 1 月 1 日与乙公司签订为期 5 年的信息系统运维合同。
// 为取得该合同，甲公司支付销售人员佣金 120,000 元（取得合同才支付），另发生尽职调查与差旅费
// 25,000 元（无论是否取得合同都会发生）。为履行合同，甲公司在提供服务前为乙公司搭建专用平台，
// 发生成本 360,000 元（与合同直接相关，增加了未来用于履约的资源，预期能够收回）；另发生员工培训费
// 50,000 元。两项资产在 60 个月内按月直线摊销。20×1 年 12 月 31 日已摊销 12 个月；甲公司预计还能
// 收取的对价为 1,000,000 元，为提供剩余服务估计将要发生的成本为 700,000 元。（金额均不含增值税；
// 自编，仿教材例题风格。）
// The assets are 120,000 and 360,000, amortised 2,000 and 6,000 a month; after 12 months they
// carry 384,000 against a difference of 300,000, so 84,000 is impaired. Every expected value is a
// constant checked by an exact script (design/tasks/FAMA-96-evidence), never computed by the
// system under test.
import type {
  ContractCostsContrast,
  ContractCostsExpectation,
  ContractCostsIssueCase,
  ContractCostsSampleClaims,
  ContractCostsSampleInputs,
  ContractCostsScenario,
} from "./contract-costs-types.ts";

export const fa47Inputs = {
  incrementalCost: "120000",
  otherAcquisitionCost: "25000",
  qualifyingFulfilmentCost: "360000",
  otherFulfilmentCost: "50000",
  amortisationMonths: "60",
  elapsedMonths: "12",
  remainingConsideration: "1000000",
  costsToCome: "700000",
} as const satisfies ContractCostsSampleInputs;

export type Fa47Change = Partial<ContractCostsSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa47(change: Fa47Change): ContractCostsSampleInputs {
  return { ...fa47Inputs, ...change };
}

/** One table 1 row: the cost to obtain's value, then the cost to fulfil's. */
export type Fa47Row = readonly [string, string];
/** Table 1: incurred, expensed, asset, monthly amortisation, amortised so far, carrying amount. */
export type Fa47CostTable = readonly [Fa47Row, Fa47Row, Fa47Row, Fa47Row, Fa47Row, Fa47Row];
/** Table 2: carrying total, consideration left, costs to come, difference, impairment, after. */
export type Fa47TestTable = readonly [string, string, string, string, string, string];
/** The two claims: the expedient, then the impairment test. */
export type Fa47Claims = readonly [
  ContractCostsSampleClaims["expedient"],
  ContractCostsSampleClaims["impairment"],
];

/** A result from its two tables, row by row, and its claims. */
export function fa47Expectation(
  [incurred, expensed, asset, monthly, amortised, carrying]: Fa47CostTable,
  [carryingTotal, considerationLeft, costsToComeShown, difference, loss, after]: Fa47TestTable,
  [expedient, impairment]: Fa47Claims,
): ContractCostsExpectation {
  return {
    status: "calculated",
    costsIncurredToObtain: incurred[0],
    costsIncurredToFulfil: incurred[1],
    expensedToObtain: expensed[0],
    expensedToFulfil: expensed[1],
    assetToObtain: asset[0],
    assetToFulfil: asset[1],
    monthlyToObtain: monthly[0],
    monthlyToFulfil: monthly[1],
    amortisedToObtain: amortised[0],
    amortisedToFulfil: amortised[1],
    carryingToObtain: carrying[0],
    carryingToFulfil: carrying[1],
    carryingTotal,
    considerationLeft,
    costsToComeShown,
    difference,
    impairmentLoss: loss,
    carryingAfter: after,
    claims: { expedient, impairment },
  };
}

/** One contrast: the change and its expected result. */
export function fa47Contrast(
  change: Fa47Change,
  ...tables: [Fa47CostTable, Fa47TestTable, Fa47Claims]
): ContractCostsContrast {
  return { inputs: withFa47(change), expected: fa47Expectation(...tables) };
}

/** Table 1's first three rows when the period is over a year: incurred, expensed, asset. */
export const fa47Capitalised: readonly [Fa47Row, Fa47Row, Fa47Row] = [
  ["145000.00", "410000.00"],
  ["25000.00", "50000.00"],
  ["120000.00", "360000.00"],
];
/** The sample's monthly amortisation over 60 months. */
export const fa47Monthly: Fa47Row = ["2000.00", "6000.00"];
/** The sample's table 1: 12 of 60 months amortised. */
export const fa47CostTable: Fa47CostTable = [
  ...fa47Capitalised,
  fa47Monthly,
  ["24000.00", "72000.00"],
  ["96000.00", "288000.00"],
];

export const fa47ContractCosts: ContractCostsScenario = {
  id: "FA-47",
  title: "合同取得成本与合同履约成本 / Contract costs",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["收入"] }],
  ...fa47Contrast(
    {},
    fa47CostTable,
    ["384000.00", "1000000.00", "700000.00", "300000.00", "84000.00", "300000.00"],
    ["capitalised", "partial"],
  ),
};

/** Cases n1–n10: every issue they raise, in Tab order. */
export const fa47FieldErrors: readonly ContractCostsIssueCase[] = [
  { inputs: withFa47({ incrementalCost: "" }), issues: ["incrementalCost required"] },
  {
    inputs: withFa47({ remainingConsideration: "   " }),
    issues: ["remainingConsideration required"],
  },
  { inputs: withFa47({ amortisationMonths: "60.5" }), issues: ["amortisationMonths invalid"] },
  { inputs: withFa47({ otherAcquisitionCost: "-0" }), issues: ["otherAcquisitionCost invalid"] },
  { inputs: withFa47({ costsToCome: "1e3" }), issues: ["costsToCome invalid"] },
  {
    inputs: withFa47({ qualifyingFulfilmentCost: "1".repeat(21) }),
    issues: ["qualifyingFulfilmentCost invalid"],
  },
  { inputs: withFa47({ incrementalCost: "10000000" }), issues: ["incrementalCost out_of_range"] },
  { inputs: withFa47({ amortisationMonths: "0" }), issues: ["amortisationMonths out_of_range"] },
  { inputs: withFa47({ elapsedMonths: "121" }), issues: ["elapsedMonths out_of_range"] },
  { inputs: withFa47({ otherFulfilmentCost: "1.234" }), issues: ["otherFulfilmentCost invalid"] },
];

/** Cases x1, x1″ and x1‴: more months amortised than the period, the one whole-set rule. */
export const fa47RuleBreaks: readonly ContractCostsIssueCase[] = [
  { inputs: withFa47({ elapsedMonths: "61" }), issues: ["elapsed_exceeds_period"] },
  {
    inputs: withFa47({ amortisationMonths: "1", elapsedMonths: "2" }),
    issues: ["elapsed_exceeds_period"],
  },
  {
    inputs: withFa47({ amortisationMonths: "12", elapsedMonths: "120" }),
    issues: ["elapsed_exceeds_period"],
  },
];
