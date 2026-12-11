// FA-24 (FAMA-48, D1141): a product warranty measured over the whole population. 1,000 units sold;
// each row's amount is the unit cost × 1,000 units, before the probability: nothing at 80%, a
// minor repair (300 × 1,000) at 15%, a major one (1,200 × 1,000) at 5%. The whole warranty
// obligation is 90% likely to cause an outflow, in one year at 5%; a supplier will reimburse
// 30,000.00 with 96% certainty. Recognised: E 105,000.00, C 105,000 ÷ 1.05 = 100,000.00, interest
// 5,000.00 and a separate asset of 30,000.00. Own data in the style of textbook examples; every
// expected value is a hand-calculated constant, never computed by the system under test (D841).
import type { ProvisionScenario, ProvisionSampleInputs } from "./provisions-types.ts";

/** The sample's three outcome rows; the contrasts reuse them. */
export const fa24Outcomes = [
  { amount: "0.00", probability: "80" },
  { amount: "300000.00", probability: "15" },
  { amount: "1200000.00", probability: "5" },
] as const;

/** The sample's input; the contrasts change one or two fields of it. */
export const fa24Inputs = {
  mode: "population",
  outcomes: fa24Outcomes,
  likelihood: "90",
  years: "1",
  rate: "5",
  reimbursement: "30000.00",
  reimbursementCertainty: "96",
} as const satisfies ProvisionSampleInputs;

/** The sample recognised with its 0 × 80% + 300,000 × 15% + 1,200,000 × 5% expected value. */
export const fa24Recognised = {
  status: "calculated",
  classification: "recognise",
  basis: "expectedValue",
  bestEstimate: "105000.00",
} as const;

export const fa24Provisions: ProvisionScenario = {
  id: "FA-24",
  title: "预计负债与或有负债 / Provisions and contingent liabilities",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["12 Current Liabilities"] },
    { book: "cpa-kuaiji", chapters: ["或有事项"] },
  ],
  inputs: fa24Inputs,
  expected: {
    ...fa24Recognised,
    carrying: "100000.00",
    firstYearInterest: "5000.00",
    reimbursementAsset: "30000.00",
  },
};
