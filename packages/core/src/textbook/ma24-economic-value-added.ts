// MA-24 (FAMA-57, D1213): economic value added on the simplified basis. The adjustment is
// (2,000,000 + 4,000,000) × 75% = 4,500,000.00, NOPAT 8,000,000 + 4,500,000 = 12,500,000.00, the
// adjusted capital 60,000,000 + 40,000,000 − 10,000,000 = 90,000,000.00, the capital charge
// 90,000,000 × 5.50% = 4,950,000.00 and EVA 7,550,000.00; ROIC 13.89% is shown only. The 5.50%
// is the sample's value, not a rule. Own data in the style of textbook examples; every expected
// value is a hand-calculated constant checked by an exact-fraction script, never computed by the
// system under test (D841).
import type {
  EconomicValueAddedExpectation,
  EconomicValueAddedFieldErrorCase,
  EconomicValueAddedSampleClaims,
  EconomicValueAddedSampleInputs,
  EconomicValueAddedScenario,
} from "./economic-value-added-types.ts";

export const ma24Inputs = {
  netProfit: "8000000.00",
  interest: "2000000.00",
  rdAdjust: "4000000.00",
  taxRate: "25.00",
  equity: "60000000.00",
  debt: "40000000.00",
  construction: "10000000.00",
  costRate: "5.50",
} as const satisfies EconomicValueAddedSampleInputs;

export const ma24EconomicValueAdded: EconomicValueAddedScenario = {
  id: "MA-24",
  title: "经济增加值 / Economic value added",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["业绩评价"] }],
  inputs: ma24Inputs,
  expected: {
    status: "calculated",
    adjustment: "4500000.00",
    nopat: "12500000.00",
    capital: "90000000.00",
    charge: "4950000.00",
    eva: "7550000.00",
    roic: "13.89",
    claims: { value: "created", profit: "profitable" },
  },
};

/** The sample with some inputs changed. */
export const withMa24 = (
  change: Partial<EconomicValueAddedSampleInputs>,
): EconomicValueAddedSampleInputs => ({ ...ma24Inputs, ...change });

/** A result with the sample's figures unless given; claims default to the sample's. */
export function withMa24Expected(
  figures: Partial<Omit<EconomicValueAddedExpectation, "claims">>,
  claims: Partial<EconomicValueAddedSampleClaims> = {},
): EconomicValueAddedExpectation {
  const sample = ma24EconomicValueAdded.expected;
  return { ...sample, ...figures, claims: { ...sample.claims, ...claims } };
}

/** Case n as one input, then one rule per row; the last rows show the cross-field rule's guard. */
export const ma24FieldErrors: readonly EconomicValueAddedFieldErrorCase[] = [
  {
    change: {
      netProfit: "",
      interest: "1.234",
      rdAdjust: "-1",
      taxRate: "50.01",
      equity: "0",
      debt: "0",
      construction: "0",
      costRate: "30.01",
    },
    issues: [
      "netProfit required",
      "interest invalid",
      "rdAdjust out_of_range",
      "taxRate out_of_range",
      "construction capital_not_positive",
      "costRate out_of_range",
    ],
  },
  { change: { netProfit: "  " }, issues: ["netProfit required"] },
  { change: { interest: "000000099999999999.99" }, issues: ["interest invalid"] },
  { change: { equity: "-0.01" }, issues: ["equity out_of_range"] },
  {
    change: { debt: "0", construction: "100000000.00" },
    issues: ["construction capital_not_positive"],
  },
  { change: { equity: "", construction: "100000000.00" }, issues: ["equity required"] },
  { change: { construction: "1.001", equity: "0" }, issues: ["construction invalid"] },
];
