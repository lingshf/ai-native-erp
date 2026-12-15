// MA-25 (FAMA-60, D1232): the credit policy decision. Current terms n/30: credit sales 24,000,000,
// 30 days, bad debts 2%, collection cost 200,000. Proposed 2/10, n/60: sales 30,000,000, half
// taking the discount, 35 days (= 50% × 10 + 50% × 60), bad debts 2.5%, collection cost 300,000.
// Variable cost rate 60%, capital cost rate 12%, a 360-day year. The proposed plan's pre-tax
// profit is 1,664,000.00 more: adopt. Own data in the style of textbook examples; every expected
// value is a hand-calculated constant checked by an exact-fraction script, never computed by the
// system under test (D841).
import type {
  CreditPolicyFieldErrorCase,
  CreditPolicySampleChange,
  CreditPolicySampleColumn,
  CreditPolicySampleInputs,
  CreditPolicyScenario,
} from "./credit-policy-types.ts";

export const ma25Inputs = {
  variableCostRate: "60.00",
  capitalCostRate: "12.00",
  current: {
    sales: "24000000.00",
    collectionDays: "30",
    badDebtRate: "2.00",
    discountRate: "0.00",
    discountShare: "0.00",
    collectionCost: "200000.00",
  },
  proposed: {
    sales: "30000000.00",
    collectionDays: "35",
    badDebtRate: "2.50",
    discountRate: "2.00",
    discountShare: "50.00",
    collectionCost: "300000.00",
  },
} as const satisfies CreditPolicySampleInputs;

/** A column from its six values in table order. */
export const ma25Column = (
  ...[contribution, interest, badDebts, discountCost, collectionCost, result]: readonly [
    string,
    string,
    string,
    string,
    string,
    string,
  ]
): CreditPolicySampleColumn => ({
  contribution,
  interest,
  badDebts,
  discountCost,
  collectionCost,
  result,
});

export const ma25CreditPolicy: CreditPolicyScenario = {
  id: "MA-25",
  title: "信用政策决策 / Credit policy decision",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }],
  inputs: ma25Inputs,
  expected: {
    status: "calculated",
    current: ma25Column("9600000.00", "144000.00", "480000.00", "0.00", "200000.00", "8776000.00"),
    proposed: ma25Column(
      "12000000.00",
      "210000.00",
      "750000.00",
      "300000.00",
      "300000.00",
      "10440000.00",
    ),
    delta: ma25Column(
      "2400000.00",
      "66000.00",
      "270000.00",
      "300000.00",
      "100000.00",
      "1664000.00",
    ),
    claims: { decision: "adopt" },
  },
};

/** The sample with some inputs changed. */
export const withMa25 = ({
  current,
  proposed,
  ...shared
}: CreditPolicySampleChange): CreditPolicySampleInputs => ({
  ...ma25Inputs,
  ...shared,
  current: { ...ma25Inputs.current, ...current },
  proposed: { ...ma25Inputs.proposed, ...proposed },
});

/** The sample's current sales padded to the 20-character limit, still valid once trimmed. */
const sales20 = "000000000024000000.0";

/** Cases n1–n3, then rows for the length rule and the cross-field rule's guard. */
export const ma25FieldErrors: readonly CreditPolicyFieldErrorCase[] = [
  {
    change: {
      variableCostRate: "60.005",
      capitalCostRate: "50.01",
      current: { sales: "", collectionDays: "30.5" },
      proposed: { badDebtRate: "100.01" },
    },
    issues: [
      "variableCostRate invalid",
      "capitalCostRate out_of_range",
      "current.sales required",
      "current.collectionDays invalid",
      "proposed.badDebtRate out_of_range",
    ],
  },
  {
    change: { current: { discountRate: "0", discountShare: "50" } },
    issues: ["current.discountShare share_without_discount"],
  },
  {
    change: {
      current: { collectionDays: "361" },
      proposed: { collectionDays: "0", collectionCost: "" },
    },
    issues: [
      "current.collectionDays out_of_range",
      "proposed.collectionDays out_of_range",
      "proposed.collectionCost required",
    ],
  },
  { change: { current: { sales: ` ${sales20} ` } }, issues: [] },
  { change: { current: { sales: `0${sales20}` } }, issues: ["current.sales invalid"] },
  { change: { current: { sales: "  " } }, issues: ["current.sales required"] },
  { change: { proposed: { sales: "0" } }, issues: ["proposed.sales out_of_range"] },
  {
    change: { proposed: { discountRate: "10.01" } },
    issues: ["proposed.discountRate out_of_range"],
  },
  {
    change: { current: { discountRate: "-1", discountShare: "50" } },
    issues: ["current.discountRate out_of_range"],
  },
  {
    change: { current: { discountRate: "", discountShare: "50" } },
    issues: ["current.discountRate required"],
  },
  { change: { proposed: { discountRate: "2", discountShare: "0" } }, issues: [] },
];
