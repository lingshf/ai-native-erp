// FA-38 (FAMA-75, D1309): a lessor's lease, finance or operating. 甲公司 leases equipment to
// 乙公司 for 5 years at 100,000 at each year end; the equipment's useful life is 6 years and it
// returns to 甲公司 with an unguaranteed residual of 20,000; the implicit rate is 6%. The receipts
// are worth 421,236.38 today and the fair value (receipts and residual) 436,181.54; both the term
// test (5 ≥ 75% × 6) and the present-value test are met, so it is a finance lease: gross
// investment 520,000.00, net investment 436,181.54, unearned finance income 83,818.46. The PO's
// own data in the style of textbook examples; every expected value is a hand-calculated constant
// checked by an integer-cent script (design/tasks/FAMA-75-evidence), never computed by the system
// under test.
import type {
  LessorLeaseContrast,
  LessorLeaseExpectation,
  LessorLeaseIssueCase,
  LessorLeaseRowExpectation,
  LessorLeaseSampleClaims,
  LessorLeaseSampleInputs,
  LessorLeaseScenario,
} from "./lessor-lease-types.ts";

export const fa38Inputs = {
  rent: "100000.00",
  periods: "5",
  ratePercent: "6.00",
  unguaranteedResidual: "20000.00",
  usefulLife: "6",
} as const satisfies LessorLeaseSampleInputs;

export type Fa38Change = Partial<LessorLeaseSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa38(change: Fa38Change): LessorLeaseSampleInputs {
  return { ...fa38Inputs, ...change };
}

type Financed = string | null;
/** PVp, FV, then G, N, UF and I1 (null for an operating lease), then n × P, in the result's order. */
export type Fa38Figures = readonly [string, string, Financed, Financed, Financed, Financed, string];
/** The term and present-value claims, in that order. */
export type Fa38Claims = readonly [
  LessorLeaseSampleClaims["term"],
  LessorLeaseSampleClaims["presentValue"],
];

/** A result from its seven figures and its two claims; either test met makes a finance lease. */
export function fa38Expectation(
  [pvp, fv, gross, net, unearned, firstInterest, total]: Fa38Figures,
  [term, presentValue]: Fa38Claims,
): LessorLeaseExpectation {
  return {
    status: "calculated",
    receiptsPresentValue: pvp,
    fairValue: fv,
    classification: term === "met" || presentValue === "met" ? "finance" : "operating",
    grossInvestment: gross,
    netInvestment: net,
    unearnedFinanceIncome: unearned,
    firstPeriodInterest: firstInterest,
    totalRentalIncome: total,
    claims: { term, presentValue },
  };
}

/** One contrast: the change, its figures and its claims. */
export const fa38Contrast = (
  change: Fa38Change,
  figures: Fa38Figures,
  claims: Fa38Claims,
): LessorLeaseContrast => ({
  inputs: withFa38(change),
  expected: fa38Expectation(figures, claims),
});

const P = "100000.00";
/** One schedule row: period, opening, finance income, receipt, closing. */
const row = (
  period: number,
  opening: string,
  interest: string,
  closing: string,
): LessorLeaseRowExpectation => ({ period, opening, interest, receipt: P, closing });

/** The sample's five rows: each closing is the rounded value still to come; the last is U. */
export const fa38Rows = [
  // closing 362,352.43 = PV of 4 rents and U at 6 %; interest 362,352.43 − 436,181.54 + 100,000
  row(1, "436181.54", "26170.89", "362352.43"),
  row(2, "362352.43", "21741.15", "284093.58"),
  row(3, "284093.58", "17045.62", "201139.20"),
  row(4, "201139.20", "12068.35", "113207.55"),
  // closing 20,000.00 = U; interest 6,792.45
  row(5, "113207.55", "6792.45", "20000.00"),
] as const;

export const fa38LessorLease: LessorLeaseScenario = {
  id: "FA-38",
  title: "出租人租赁 / Lessor lease",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["Long-term liabilities"] },
    { book: "cpa-kuaiji", chapters: ["租赁"] },
  ],
  inputs: fa38Inputs,
  expected: fa38Expectation(
    ["421236.38", "436181.54", "520000.00", "436181.54", "83818.46", "26170.89", "500000.00"],
    ["met", "met"],
  ),
};

/** 21 characters: one past the length rule. */
const twentyOne = "000000000000100000.00";

/** Cases n1–n3 and n4″: the inputs and every field issue they raise, in Tab order. */
export const fa38FieldErrors: readonly LessorLeaseIssueCase[] = [
  { inputs: withFa38({ rent: "" }), issues: ["rent required"] },
  { inputs: withFa38({ periods: "" }), issues: ["periods required"] },
  { inputs: withFa38({ ratePercent: "" }), issues: ["ratePercent required"] },
  { inputs: withFa38({ unguaranteedResidual: "" }), issues: ["unguaranteedResidual required"] },
  { inputs: withFa38({ usefulLife: "" }), issues: ["usefulLife required"] },
  { inputs: withFa38({ rent: "0" }), issues: ["rent out_of_range"] },
  { inputs: withFa38({ rent: "1000000000" }), issues: ["rent out_of_range"] },
  { inputs: withFa38({ periods: "0" }), issues: ["periods out_of_range"] },
  { inputs: withFa38({ periods: "61" }), issues: ["periods out_of_range"] },
  { inputs: withFa38({ ratePercent: "20.01" }), issues: ["ratePercent out_of_range"] },
  {
    inputs: withFa38({ unguaranteedResidual: "-0.01" }),
    issues: ["unguaranteedResidual out_of_range"],
  },
  { inputs: withFa38({ usefulLife: "0" }), issues: ["usefulLife out_of_range"] },
  { inputs: withFa38({ usefulLife: "101" }), issues: ["usefulLife out_of_range"] },
  { inputs: withFa38({ rent: "100000.001" }), issues: ["rent invalid"] },
  { inputs: withFa38({ ratePercent: "6%" }), issues: ["ratePercent invalid"] },
  { inputs: withFa38({ periods: "5.0" }), issues: ["periods invalid"] },
  { inputs: withFa38({ rent: twentyOne }), issues: ["rent invalid"] },
  // n4″: with a field issue the whole-set rule is not judged.
  {
    inputs: withFa38({ periods: "7", unguaranteedResidual: "" }),
    issues: ["unguaranteedResidual required"],
  },
];

/** Case n4: a lease term longer than the useful life breaks the whole-set rule. */
export const fa38RuleBreaks: readonly LessorLeaseIssueCase[] = [
  { inputs: withFa38({ periods: "7" }), issues: ["term_exceeds_life"] },
  { inputs: withFa38({ periods: "8" }), issues: ["term_exceeds_life"] },
];
