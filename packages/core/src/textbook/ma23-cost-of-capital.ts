// MA-23 (FAMA-56, D1195): weighted average cost of capital. CAPM gives 3.00 + 1.20 × 6.00 =
// 10.20%, the dividend growth model 1.50 / 25.00 + 5.00 = 11.00%, debt after tax 6.00 × 75% =
// 4.50%; with market values 40 : 60 the two WACCs are 7.92% and 8.40%, and the tax shield is
// 0.4 × 1.50 = 0.60 points. Own data in the style of textbook examples; every expected value is a
// hand-calculated constant checked by an exact-fraction script, never computed by the system
// under test (D841).
import type {
  CostOfCapitalExpectation,
  CostOfCapitalFieldErrorCase,
  CostOfCapitalSampleClaims,
  CostOfCapitalSampleInputs,
  CostOfCapitalScenario,
} from "./cost-of-capital-types.ts";

export const ma23Inputs = {
  riskFree: "3.00",
  beta: "1.20",
  marketReturn: "9.00",
  dividend: "1.50",
  price: "25.00",
  growth: "5.00",
  debtRate: "6.00",
  taxRate: "25.00",
  debtValue: "4000000.00",
  equityValue: "6000000.00",
} as const satisfies CostOfCapitalSampleInputs;

export const ma23CostOfCapital: CostOfCapitalScenario = {
  id: "MA-23",
  title: "加权平均资本成本 / Weighted average cost of capital",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["资本成本"] }],
  inputs: ma23Inputs,
  expected: {
    status: "calculated",
    equityCapm: "10.20",
    equityDdm: "11.00",
    afterTaxDebt: "4.50",
    debtWeight: "40.00",
    equityWeight: "60.00",
    waccCapm: "7.92",
    waccDdm: "8.40",
    taxShield: "0.60",
    claims: { debt: "cheaper", equityGap: "ddmHigher" },
  },
};

/** The sample with some inputs changed. */
export const withMa23 = (
  change: Partial<CostOfCapitalSampleInputs>,
): CostOfCapitalSampleInputs => ({
  ...ma23Inputs,
  ...change,
});

/** A result with the sample's figures unless given; claims default to the sample's. */
export function withMa23Expected(
  figures: Partial<Omit<CostOfCapitalExpectation, "claims">>,
  claims: Partial<CostOfCapitalSampleClaims> = {},
): CostOfCapitalExpectation {
  const sample = ma23CostOfCapital.expected;
  return { ...sample, ...figures, claims: { ...sample.claims, ...claims } };
}

/** Case n, one rule per row; the last shows Rm is not judged against an empty Rf. */
export const ma23FieldErrors: readonly CostOfCapitalFieldErrorCase[] = [
  { change: { marketReturn: "2.00" }, issues: ["marketReturn below_risk_free"] },
  { change: { beta: "5.01" }, issues: ["beta out_of_range"] },
  { change: { taxRate: "50.01" }, issues: ["taxRate out_of_range"] },
  { change: { debtRate: "1.234" }, issues: ["debtRate invalid"] },
  { change: { equityValue: "0.00" }, issues: ["equityValue out_of_range"] },
  { change: { price: "" }, issues: ["price required"] },
  { change: { growth: "-1" }, issues: ["growth out_of_range"] },
  { change: { dividend: "0.00" }, issues: ["dividend out_of_range"] },
  { change: { riskFree: "", marketReturn: "2.00" }, issues: ["riskFree required"] },
];
