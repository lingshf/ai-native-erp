// FA-25 (FAMA-50, D1149): a factory built over one year. A specific borrowing of 2,000,000 at 6%
// from the start of the year, its idle funds earning 0.25% a month; general borrowings of
// 3,000,000 at 8% and 2,000,000 at 5%. Capitalised January to December, but an abnormal stoppage
// from May to August (four months) suspends it. Spent 1,500,000 in January, 1,000,000 in April
// and 1,500,000 in September, each at the start of its month. Eight months capitalised: Ic
// 80,000.00 less idle income 500,000 × 0.25% × 3 = 3,750.00; the general part is 708,333.33… ×
// 6.8% = 48,166.67. Own data in the style of textbook examples; every expected value is a
// hand-calculated constant, never computed by the system under test (D841).
import type {
  BorrowingCostsSampleClaims,
  BorrowingCostsSampleInputs,
  BorrowingCostsScenario,
} from "./borrowing-costs-types.ts";

/** The sample's two general borrowings; the contrasts replace them. */
export const fa25General = [
  { principal: "3000000.00", rate: "8" },
  { principal: "2000000.00", rate: "5" },
] as const;

/** The sample's input; the contrasts change one or two parts of it. */
export const fa25Inputs = {
  start: "1",
  end: "12",
  interruption: { from: "5", to: "8", abnormal: true },
  specific: { principal: "2000000.00", rate: "6", idleYield: "0.25" },
  general: fa25General,
  expenditures: [
    { month: "1", amount: "1500000.00" },
    { month: "4", amount: "1000000.00" },
    { month: "9", amount: "1500000.00" },
  ],
} as const satisfies BorrowingCostsSampleInputs;

/** The sample's claims: suspended, idle funds earning, part expensed, below the cap. */
export const fa25Claims = {
  suspension: "suspended",
  period: "some",
  specific: "present",
  idle: "positive",
  specificAllocation: "partly",
  general: "belowCap",
} as const satisfies BorrowingCostsSampleClaims;

export const fa25BorrowingCosts: BorrowingCostsScenario = {
  id: "FA-25",
  title: "借款费用资本化 / Borrowing costs capitalisation",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["11 Long-Term Assets"] },
    { book: "cpa-kuaiji", chapters: ["借款费用"] },
  ],
  inputs: fa25Inputs,
  expected: {
    status: "calculated",
    capitalisedMonths: 8,
    suspendedMonths: [5, 6, 7, 8],
    claims: fa25Claims,
    specificInterest: "120000.00",
    periodInterest: "80000.00",
    idleIncome: "3750.00",
    specificCapitalised: "76250.00",
    specificExpensed: "40000.00",
    generalInterest: "340000.00",
    capitalisationRate: "6.8000",
    weightedExcess: "708333.33",
    generalCapitalised: "48166.67",
    generalExpensed: "291833.33",
    totalCapitalised: "124416.67",
    totalExpensed: "331833.33",
  },
};
