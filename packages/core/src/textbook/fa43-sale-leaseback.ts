// FA-43 (FAMA-88, D1336): a seller-lessee transfers an asset carried at 3,000,000 with a fair
// value of 5,000,000 for 5,400,000, a sale, and leases it back for 10 years at 480,000 a year in
// arrears, discounted at 5%. The annuity factor 7.7217 gives a lease value of 3,706,432.77; the
// 400,000 above fair value is extra financing, so the leaseback at market terms is 3,306,432.77,
// the right-of-use asset 3,000,000 × 3,306,432.77 ÷ 5,000,000 = 1,983,859.66, and of the
// 2,000,000 gain only 677,426.89 is recognised, 1,322,573.11 retained. The PO's own data in the
// style of textbook examples; every expected value is a constant checked by an integer-cent
// script (design/tasks/FAMA-88-evidence), never computed by the system under test.
import type {
  SaleLeasebackContrast,
  SaleLeasebackIssueCase,
  SaleLeasebackNotSaleExpectation,
  SaleLeasebackSaleExpectation,
  SaleLeasebackSampleClaims,
  SaleLeasebackSampleInputs,
  SaleLeasebackScenario,
} from "./sale-leaseback-types.ts";

export const fa43Inputs = {
  transfer: "sale",
  carryingAmount: "3000000.00",
  fairValue: "5000000.00",
  price: "5400000.00",
  annualRent: "480000.00",
  term: "10",
  discountRate: "5.00",
} as const satisfies SaleLeasebackSampleInputs;

export type Fa43Change = Partial<SaleLeasebackSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa43(change: Fa43Change): SaleLeasebackSampleInputs {
  return { ...fa43Inputs, ...change };
}

/** A, L, E and M: the leaseback's present value table. */
export type Fa43LeaseValue = readonly [string, string, string, string];
/** ROU, K, G and RT: the right-of-use asset and the gain's split. */
export type Fa43Gain = readonly [string, string, string, string];
/** LL, LP and the entry's total: the journal's credits that differ, and its balance. */
export type Fa43Entry = readonly [string, string, string];

/** The two claims, pricing then the gain's share. */
export type Fa43Claims = readonly [
  SaleLeasebackSampleClaims["pricing"],
  SaleLeasebackSampleClaims["gainShare"],
];

/** A sale's result from its three groups of figures, in order, and its claims. */
export function fa43Expectation(
  [annuityFactor, presentValue, offMarketAmount, marketValue]: Fa43LeaseValue,
  [rightOfUseAsset, totalGain, recognisedGain, retainedGain]: Fa43Gain,
  [leaseLiability, extraFinancing, entryTotal]: Fa43Entry,
  [pricing, gainShare]: Fa43Claims,
): SaleLeasebackSaleExpectation {
  return {
    status: "calculated",
    transfer: "sale",
    annuityFactor,
    presentValue,
    offMarketAmount,
    marketValue,
    rightOfUseAsset,
    totalGain,
    recognisedGain,
    retainedGain,
    leaseLiability,
    extraFinancing,
    entryTotal,
    claims: { pricing, gainShare },
  };
}

/** Not a sale: the price received is the financial liability and the entry's total. */
export function fa43NotSale(price: string): SaleLeasebackNotSaleExpectation {
  return {
    status: "calculated",
    transfer: "notSale",
    financialLiability: price,
    entryTotal: price,
    claims: { pricing: "notSale", gainShare: "notSale" },
  };
}

/** One contrast: the change and its expected result. */
export const fa43Contrast = (
  change: Fa43Change,
  expected: SaleLeasebackContrast["expected"],
): SaleLeasebackContrast => ({ inputs: withFa43(change), expected });

export const fa43SaleLeaseback: SaleLeasebackScenario = {
  id: "FA-43",
  title: "售后租回（卖方承租人） / Sale and leaseback (seller-lessee)",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["租赁"] }],
  inputs: fa43Inputs,
  expected: fa43Expectation(
    ["7.7217", "3706432.77", "400000.00", "3306432.77"],
    ["1983859.66", "2000000.00", "677426.89", "1322573.11"],
    ["3306432.77", "400000.00", "7383859.66"],
    ["aboveFair", "mostDeferred"],
  ),
};

/** 20 and 21 characters: the length rule's edge (n8). */
const twentyOne = "5000000.00".padStart(21, "0");

/** Cases n1–n8 and the other field errors: the inputs and every issue they raise, in Tab order. */
export const fa43FieldErrors: readonly SaleLeasebackIssueCase[] = [
  { inputs: withFa43({ term: "0" }), issues: ["term out_of_range"] },
  { inputs: withFa43({ term: "2.5" }), issues: ["term invalid"] },
  { inputs: withFa43({ discountRate: "0" }), issues: ["discountRate out_of_range"] },
  { inputs: withFa43({ discountRate: "100.00" }), issues: ["discountRate out_of_range"] },
  { inputs: withFa43({ carryingAmount: "-0" }), issues: ["carryingAmount invalid"] },
  { inputs: withFa43({ price: "5,400,000" }), issues: ["price invalid"] },
  { inputs: withFa43({ annualRent: "" }), issues: ["annualRent required"] },
  { inputs: withFa43({ fairValue: twentyOne }), issues: ["fairValue invalid"] },
  { inputs: withFa43({ term: "31" }), issues: ["term out_of_range"] },
  { inputs: withFa43({ fairValue: "0" }), issues: ["fairValue out_of_range"] },
  { inputs: withFa43({ annualRent: "-1" }), issues: ["annualRent invalid"] },
  // With a field issue the whole-set rules are not judged (R 750,000 alone is r3).
  {
    inputs: withFa43({ annualRent: "750000.00", discountRate: "" }),
    issues: ["discountRate required"],
  },
  {
    inputs: withFa43({ carryingAmount: "", price: "1e6", term: "40" }),
    issues: ["carryingAmount required", "price invalid", "term out_of_range"],
  },
];

/** Cases r1, r1s, r2, r3, r3′ and r13: the whole-set rules, each reported alone. */
export const fa43RuleBreaks: readonly SaleLeasebackIssueCase[] = [
  { inputs: withFa43({ fairValue: "2999999.99" }), issues: ["fair_value_below_carrying"] },
  {
    inputs: withFa43({ transfer: "notSale", fairValue: "2999999.99" }),
    issues: ["fair_value_below_carrying"],
  },
  {
    inputs: withFa43({ term: "1", annualRent: "1050000.00", price: "6000000.00" }),
    issues: ["leaseback_not_positive"],
  },
  { inputs: withFa43({ annualRent: "750000.00" }), issues: ["leaseback_whole_asset"] },
  { inputs: withFa43({ term: "1", annualRent: "5670000.00" }), issues: ["leaseback_whole_asset"] },
  // Below the carrying amount and the whole asset: only the first rule is reported.
  {
    inputs: withFa43({ fairValue: "2999999.99", annualRent: "750000.00" }),
    issues: ["fair_value_below_carrying"],
  },
];
