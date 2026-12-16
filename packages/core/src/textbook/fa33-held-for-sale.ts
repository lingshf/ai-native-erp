// FA-33 (FAMA-64, D1256): a non-current asset held for sale (CAS 42). 甲公司's machine cost
// 1,000,000.00, with accumulated depreciation of 400,000.00 and an impairment of 50,000.00 before
// classification. Classified as held for sale at a fair value of 520,000.00 less costs to sell of
// 20,000.00, it is written down by 50,000.00; at the reporting date the fair value is 540,000.00
// less 15,000.00, so 25,000.00 is reversed within the impairment since classification. The PO's
// own data in the style of textbook examples; every expected value is a hand-calculated constant
// checked by an integer-cent script (design/tasks/FAMA-64-evidence), never computed by the system
// under test.
import type {
  HeldForSaleContrast,
  HeldForSaleExpectation,
  HeldForSaleIssueCase,
  HeldForSaleSampleClaims,
  HeldForSaleSampleInputs,
  HeldForSaleScenario,
} from "./held-for-sale-types.ts";

export const fa33Inputs = {
  cost: "1000000.00",
  accumulatedDepreciation: "400000.00",
  priorImpairment: "50000.00",
  classificationFairValue: "520000.00",
  classificationCostsToSell: "20000.00",
  closingFairValue: "540000.00",
  closingCostsToSell: "15000.00",
} as const satisfies HeldForSaleSampleInputs;

export type Fa33Change = Partial<HeldForSaleSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa33(change: Fa33Change): HeldForSaleSampleInputs {
  return { ...fa33Inputs, ...change };
}

/** BV, NRV0, L0, CA0, NRV1, L1, R, U, CA1 and the allowance, in the result's order. */
export type Fa33Figures = readonly [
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
type Claims = readonly [
  HeldForSaleSampleClaims["classification"],
  HeldForSaleSampleClaims["remeasurement"],
];

/** A result from its ten figures and its two claims. */
export function fa33Expectation(
  [bv, nrv0, l0, ca0, nrv1, l1, r, u, ca1, net]: Fa33Figures,
  [classification, remeasurement]: Claims,
): HeldForSaleExpectation {
  return {
    status: "calculated",
    bookValue: bv,
    classificationNet: nrv0,
    classificationImpairment: l0,
    carryingAmountAfterClassification: ca0,
    closingNet: nrv1,
    closingImpairment: l1,
    reversal: r,
    unrecognisedIncrease: u,
    closingCarryingAmount: ca1,
    impairmentAllowance: net,
    claims: { classification, remeasurement },
  };
}

/** One contrast: the change, its figures and its claims. */
export const fa33Contrast = (
  change: Fa33Change,
  figures: Fa33Figures,
  claims: Claims,
): HeldForSaleContrast => ({
  inputs: withFa33(change),
  expected: fa33Expectation(figures, claims),
});

export const fa33HeldForSale: HeldForSaleScenario = {
  id: "FA-33",
  title: "持有待售资产 / Assets held for sale",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["持有待售的非流动资产、处置组和终止经营"] }],
  inputs: fa33Inputs,
  expected: fa33Expectation(
    [
      "550000.00",
      "500000.00",
      "50000.00",
      "500000.00",
      "525000.00",
      "0.00",
      "25000.00",
      "0.00",
      "525000.00",
      "25000.00",
    ],
    ["impaired", "reversal"],
  ),
};

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const fa33FieldErrors: readonly HeldForSaleIssueCase[] = [
  {
    inputs: withFa33({
      cost: "",
      accumulatedDepreciation: "abc",
      classificationCostsToSell: "-0.01",
    }),
    issues: [
      "cost required",
      "accumulatedDepreciation invalid",
      "classificationCostsToSell out_of_range",
    ],
  },
  {
    inputs: withFa33({ cost: "-0", priorImpairment: "-0", closingFairValue: "1000000000.00" }),
    issues: ["cost out_of_range", "closingFairValue out_of_range"],
  },
  {
    inputs: withFa33({ cost: "000000000001000000.00", closingCostsToSell: "1.001" }),
    issues: ["cost invalid", "closingCostsToSell invalid"],
  },
];

/** Cases rb, rc0, rc1 and rall: the whole-set rules each breaks, in their fixed order. */
export const fa33RuleBreaks: readonly HeldForSaleIssueCase[] = [
  { inputs: withFa33({ priorImpairment: "600000.01" }), issues: ["book_value_negative"] },
  {
    inputs: withFa33({ classificationCostsToSell: "520000.01" }),
    issues: ["classification_net_negative"],
  },
  { inputs: withFa33({ closingCostsToSell: "540000.01" }), issues: ["closing_net_negative"] },
  {
    inputs: withFa33({
      priorImpairment: "600000.01",
      classificationCostsToSell: "520000.01",
      closingCostsToSell: "540000.01",
    }),
    issues: ["book_value_negative", "classification_net_negative", "closing_net_negative"],
  },
];
