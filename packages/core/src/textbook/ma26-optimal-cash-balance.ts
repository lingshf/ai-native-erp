// MA-26 (FAMA-61, D1233): the optimal cash balance by the inventory (Baumol) model. Annual cash
// requirement 360,000, 300 per conversion, securities yield 6%, current balance 100,000. C* =
// √(2 × 360,000 × 300 / 6%) = 60,000.00 exactly; at C* each cost is 1,800.00, at the current
// balance the total is 4,080.00, 480.00 more: the current balance is above C*. Own data in the
// style of textbook examples; every expected value is a hand-calculated constant checked by an
// exact-fraction script, never computed by the system under test (D841).
import type {
  OptimalCashBalanceFieldErrorCase,
  OptimalCashBalanceSampleColumn,
  OptimalCashBalanceSampleInputs,
  OptimalCashBalanceScenario,
} from "./optimal-cash-balance-types.ts";

export const ma26Inputs = {
  cashRequirement: "360000.00",
  conversionCost: "300.00",
  opportunityRate: "6.00",
  currentBalance: "100000.00",
} as const satisfies OptimalCashBalanceSampleInputs;

/** A column from its five values in table order. */
export const ma26Column = (
  ...[balance, opportunityCost, transactionCost, totalCost, conversions]: readonly [
    string,
    string,
    string,
    string,
    string,
  ]
): OptimalCashBalanceSampleColumn => ({
  balance,
  opportunityCost,
  transactionCost,
  totalCost,
  conversions,
});

export const ma26OptimalCashBalance: OptimalCashBalanceScenario = {
  id: "MA-26",
  title: "最佳现金持有量 / Optimal cash balance",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }],
  inputs: ma26Inputs,
  expected: {
    status: "calculated",
    optimal: ma26Column("60000.00", "1800.00", "1800.00", "3600.00", "6.00"),
    current: ma26Column("100000.00", "3000.00", "1080.00", "4080.00", "3.60"),
    delta: "480.00",
    claims: { position: "above" },
  },
};

/** The sample with some inputs changed. */
export const withMa26 = (
  change: Partial<OptimalCashBalanceSampleInputs>,
): OptimalCashBalanceSampleInputs => ({ ...ma26Inputs, ...change });

/** The sample's T padded to the 20-character limit, still 360,000.00. */
const requirement20 = "00000000000360000.00";

/** Cases n1–n3, then rows for the length rule and blanks. */
export const ma26FieldErrors: readonly OptimalCashBalanceFieldErrorCase[] = [
  {
    change: { cashRequirement: "360000.001", opportunityRate: "0", currentBalance: "" },
    issues: ["cashRequirement invalid", "opportunityRate out_of_range", "currentBalance required"],
  },
  {
    change: {
      cashRequirement: `0${requirement20}`,
      conversionCost: "0",
      opportunityRate: "100.01",
    },
    issues: [
      "cashRequirement invalid",
      "conversionCost out_of_range",
      "opportunityRate out_of_range",
    ],
  },
  {
    change: {
      cashRequirement: "0",
      conversionCost: "abc",
      opportunityRate: "6.005",
      currentBalance: "100000000000.00",
    },
    issues: [
      "cashRequirement out_of_range",
      "conversionCost invalid",
      "opportunityRate invalid",
      "currentBalance out_of_range",
    ],
  },
  { change: { cashRequirement: requirement20 }, issues: [] },
  { change: { cashRequirement: ` ${requirement20} ` }, issues: [] },
  { change: { currentBalance: "  " }, issues: ["currentBalance required"] },
  { change: { conversionCost: "100000000.00" }, issues: ["conversionCost out_of_range"] },
  { change: { currentBalance: "-1" }, issues: ["currentBalance out_of_range"] },
];
