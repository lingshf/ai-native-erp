// MA-30 (FAMA-71, D1285): bond valuation with yearly coupons and the principal repaid at
// maturity. 甲公司 considers a five-year bond issued today: face value 1,000.00, an 8% coupon paid
// at each year end, a required return (discount rate) of 10% and a market price of 920.00. The
// coupons are worth 303.26 and the principal 620.92 today: a value of 924.18, below face value
// (a discount) yet 4.18 above the price, so the bond is worth buying. The PO's own data in the
// style of textbook examples; every expected value is a hand-calculated constant checked by an
// integer-cent script (design/tasks/FAMA-71-evidence), never computed by the system under test.
import type {
  BondValuationContrast,
  BondValuationExpectation,
  BondValuationIssueCase,
  BondValuationSampleClaims,
  BondValuationSampleInputs,
  BondValuationScenario,
} from "./bond-valuation-types.ts";

export const ma30Inputs = {
  faceValue: "1000.00",
  couponRate: "8.00",
  discountRate: "10.00",
  years: "5",
  price: "920.00",
} as const satisfies BondValuationSampleInputs;

export type Ma30Change = Partial<BondValuationSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa30(change: Ma30Change): BondValuationSampleInputs {
  return { ...ma30Inputs, ...change };
}

/** I, PVI, PVM, V and D, in the result's order. */
export type Ma30Figures = readonly [string, string, string, string, string];
/** The pricing and decision claims, in that order. */
export type Ma30Claims = readonly [
  BondValuationSampleClaims["pricing"],
  BondValuationSampleClaims["decision"],
];

/** A result from its five figures and its two claims. */
export function ma30Expectation(
  [interest, interestValue, principalValue, bondValue, valueLessPrice]: Ma30Figures,
  [pricing, decision]: Ma30Claims,
): BondValuationExpectation {
  return {
    status: "calculated",
    annualInterest: interest,
    interestPresentValue: interestValue,
    principalPresentValue: principalValue,
    bondValue,
    valueLessPrice,
    claims: { pricing, decision },
  };
}

/** One contrast: the change, its figures and its claims. */
export const ma30Contrast = (
  change: Ma30Change,
  figures: Ma30Figures,
  claims: Ma30Claims,
): BondValuationContrast => ({
  inputs: withMa30(change),
  expected: ma30Expectation(figures, claims),
});

export const ma30BondValuation: BondValuationScenario = {
  id: "MA-30",
  title: "债券价值评估 / Bond valuation",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["债券、股票价值评估"] }],
  inputs: ma30Inputs,
  expected: ma30Expectation(["80.00", "303.26", "620.92", "924.18", "4.18"], ["discount", "worth"]),
};

const twentyOne = "000000000000000920.00";

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const ma30FieldErrors: readonly BondValuationIssueCase[] = [
  { inputs: withMa30({ faceValue: "" }), issues: ["faceValue required"] },
  { inputs: withMa30({ faceValue: "0" }), issues: ["faceValue out_of_range"] },
  { inputs: withMa30({ faceValue: "1000000000" }), issues: ["faceValue out_of_range"] },
  { inputs: withMa30({ couponRate: "100.01" }), issues: ["couponRate out_of_range"] },
  { inputs: withMa30({ discountRate: "-0.01" }), issues: ["discountRate out_of_range"] },
  { inputs: withMa30({ years: "0" }), issues: ["years out_of_range"] },
  { inputs: withMa30({ years: "31" }), issues: ["years out_of_range"] },
  { inputs: withMa30({ price: "0" }), issues: ["price out_of_range"] },
  { inputs: withMa30({ years: "5.5" }), issues: ["years invalid"] },
  { inputs: withMa30({ years: "5.0" }), issues: ["years invalid"] },
  { inputs: withMa30({ price: "920.001" }), issues: ["price invalid"] },
  { inputs: withMa30({ price: twentyOne }), issues: ["price invalid"] },
];
