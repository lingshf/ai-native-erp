// MA-34 (FAMA-77, D1311): the lessee's lease-or-buy decision. 甲公司 needs equipment costing
// 1,200,000 with an 8-year tax depreciation life; it can borrow at 8% before tax to buy it, or
// lease it for 6 years at 230,000 at each year end, and the equipment would sell for 200,000 at
// the end of the lease; the tax rate is 25% and the residual is discounted at 12%. At the 6.00%
// after-tax borrowing rate, the net cost of buying is 901,616.25 and the after-tax rent costs
// 848,234.25 in present value, so the net advantage of leasing is 53,382.00. The PO's own data in
// the style of textbook examples; every expected value is a hand-calculated constant checked by
// an exact-fraction script (design/tasks/FAMA-77-evidence), never computed by the system under
// test.
import type {
  LeaseOrBuyContrast,
  LeaseOrBuyExpectation,
  LeaseOrBuyIssueCase,
  LeaseOrBuySampleClaims,
  LeaseOrBuySampleInputs,
  LeaseOrBuyScenario,
} from "./lease-or-buy-types.ts";

export const ma34Inputs = {
  purchaseCost: "1200000.00",
  taxLife: "8",
  leaseTerm: "6",
  annualRent: "230000.00",
  residualProceeds: "200000.00",
  taxRate: "25.00",
  borrowingRate: "8.00",
  residualRate: "12.00",
} as const satisfies LeaseOrBuySampleInputs;

export type Ma34Change = Partial<LeaseOrBuySampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa34(change: Ma34Change): LeaseOrBuySampleInputs {
  return { ...ma34Inputs, ...change };
}

/** r, AF and DF, in the discount table's order. */
export type Ma34Factors = readonly [string, string, string];
/** D, S, PVS, BV, G, TG, RC, PVR, PC, LA, PVL and NAL, in the result's order. */
export type Ma34Figures = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];
/** The decision and residual-tax claims, in that order. */
export type Ma34Claims = readonly [
  LeaseOrBuySampleClaims["decision"],
  LeaseOrBuySampleClaims["residualTax"],
];

/** A result from its three factors, its twelve amounts and its two claims. */
export function ma34Expectation(
  [afterTaxBorrowingRate, annuityFactor, discountFactor]: Ma34Factors,
  figures: Ma34Figures,
  [decision, residualTax]: Ma34Claims,
): LeaseOrBuyExpectation {
  const [
    annualDepreciation,
    depreciationTaxShield,
    pvTaxShields,
    bookValueAtEnd,
    disposalGain,
    gainTax,
    afterTaxResidual,
    pvResidual,
    netCostOfBuying,
    afterTaxRent,
    pvAfterTaxRent,
    netAdvantageOfLeasing,
  ] = figures;
  return {
    status: "calculated",
    afterTaxBorrowingRate,
    annuityFactor,
    discountFactor,
    annualDepreciation,
    depreciationTaxShield,
    pvTaxShields,
    bookValueAtEnd,
    disposalGain,
    gainTax,
    afterTaxResidual,
    pvResidual,
    netCostOfBuying,
    afterTaxRent,
    pvAfterTaxRent,
    netAdvantageOfLeasing,
    claims: { decision, residualTax },
  };
}

/** One contrast: the change, its factors, its amounts and its claims. */
export const ma34Contrast = (
  change: Ma34Change,
  factors: Ma34Factors,
  figures: Ma34Figures,
  claims: Ma34Claims,
): LeaseOrBuyContrast => ({
  inputs: withMa34(change),
  expected: ma34Expectation(factors, figures, claims),
});

/** The sample's factors: 6.00%, AF(6%, 6) and DF(12%, 6); most contrasts keep them. */
export const ma34Factors: Ma34Factors = ["6.00", "4.9173", "0.5066"];

export const ma34LeaseOrBuy: LeaseOrBuyScenario = {
  id: "MA-34",
  title: "租赁或购买决策 / Lease or buy",
  source: "自编，仿教材例题风格",
  // MA-34 opens the long-term financing group (D1311 ①).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["长期筹资"] }],
  inputs: ma34Inputs,
  expected: ma34Expectation(
    ma34Factors,
    [
      "150000.00",
      "37500.00",
      "184398.75",
      "300000.00",
      "-100000.00",
      "-25000.00",
      "225000.00",
      "113985.00",
      "901616.25",
      "172500.00",
      "848234.25",
      "53382.00",
    ],
    ["leaseBetter", "noGainTax"],
  ),
};

/** 21 characters: one past the length rule. */
const twentyOne = "230000.00".padStart(21, "0");

/** Cases n1–n3 and x′ and the field rules: the inputs and every field issue, in Tab order. */
export const ma34FieldErrors: readonly LeaseOrBuyIssueCase[] = [
  { inputs: withMa34({ purchaseCost: "" }), issues: ["purchaseCost required"] },
  { inputs: withMa34({ residualRate: "" }), issues: ["residualRate required"] },
  { inputs: withMa34({ purchaseCost: "0" }), issues: ["purchaseCost out_of_range"] },
  { inputs: withMa34({ taxLife: "0" }), issues: ["taxLife out_of_range"] },
  { inputs: withMa34({ leaseTerm: "51" }), issues: ["leaseTerm out_of_range"] },
  { inputs: withMa34({ annualRent: "10000000" }), issues: ["annualRent out_of_range"] },
  { inputs: withMa34({ borrowingRate: "100.01" }), issues: ["borrowingRate out_of_range"] },
  // n1: a life takes no decimal point.
  { inputs: withMa34({ taxLife: "8.0" }), issues: ["taxLife invalid"] },
  // n2: the tax rate stops at 99.99%.
  { inputs: withMa34({ taxRate: "100" }), issues: ["taxRate out_of_range"] },
  // n3: no percent sign.
  { inputs: withMa34({ borrowingRate: "8%" }), issues: ["borrowingRate invalid"] },
  { inputs: withMa34({ residualProceeds: "-0" }), issues: ["residualProceeds invalid"] },
  { inputs: withMa34({ taxRate: "25.001" }), issues: ["taxRate invalid"] },
  { inputs: withMa34({ annualRent: twentyOne }), issues: ["annualRent invalid"] },
  // x′: with a field issue the whole-set rule is not judged.
  { inputs: withMa34({ leaseTerm: "9", annualRent: "" }), issues: ["annualRent required"] },
];

/** Case x: a lease term longer than the tax life breaks the whole-set rule. */
export const ma34RuleBreaks: readonly LeaseOrBuyIssueCase[] = [
  { inputs: withMa34({ leaseTerm: "9" }), issues: ["lease_exceeds_tax_life"] },
  { inputs: withMa34({ leaseTerm: "50", taxLife: "49" }), issues: ["lease_exceeds_tax_life"] },
];
