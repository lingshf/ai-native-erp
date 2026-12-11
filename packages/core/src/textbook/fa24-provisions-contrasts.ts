// FA-24 (FAMA-48, D1141): the task book's contrasts 2–12 (case 1 is the sample) with every key by
// hand (D841), and cases 13 and 13′'s field errors. Each one is the counterexample to some
// sentence of the claim list: the basis by mode (2, 2x, 5), the tier boundaries (3, 4), virtual
// certainty (6) and the cap (7), discounting over years, at 0% and not at all (8, 9, 9′), a tie of
// the most likely outcome (10), the limits (11, 11b) and the smallest midpoint (12).
import { fa24Inputs, fa24Outcomes, fa24Recognised } from "./fa24-provisions.ts";
import type {
  ProvisionContrast,
  ProvisionExpectation,
  ProvisionSampleInputs,
} from "./provisions-types.ts";

const MAX = "999999999.99";
const zeros = { carrying: "0.00", firstYearInterest: "0.00", reimbursementAsset: "0.00" };
/** The sample's E 105,000.00 with its tier: C, interest and A are 0 unless recognised. */
const sampleTier = (classification: "disclose" | "none"): ProvisionExpectation => ({
  ...fa24Recognised,
  classification,
  ...zeros,
});
/** The sample recognised, discounted one year at 5%; A as given. */
const sampleRecognised = (reimbursementAsset: string): ProvisionExpectation => ({
  ...fa24Recognised,
  carrying: "100000.00",
  firstYearInterest: "5000.00",
  reimbursementAsset,
});
/** E 105,000.00 not discounted: C = E and no interest; A 30,000.00. */
const undiscounted = sampleRecognised("30000.00");
const notDiscounted = { ...undiscounted, carrying: "105000.00", firstYearInterest: "0.00" };
const twoOutcomes = [
  { amount: "600000.00", probability: "60" },
  { amount: "900000.00", probability: "40" },
];
const range = (low: string, high: string): ProvisionSampleInputs => {
  const { outcomes: _rows, ...common } = fa24Inputs;
  return { ...common, mode: "range", low, high };
};
const largest = {
  mode: "population",
  outcomes: Array.from({ length: 5 }, () => ({ amount: MAX, probability: "20" })),
  likelihood: "100",
  years: "30",
  rate: "0.01",
  reimbursement: MAX,
  reimbursementCertainty: "100",
} as const satisfies ProvisionSampleInputs;
const recognised = (basis: ProvisionExpectation["basis"], figures: readonly string[]) => {
  const [bestEstimate = "", carrying = "", firstYearInterest = "", reimbursementAsset = ""] =
    figures;
  return {
    status: "calculated",
    classification: "recognise",
    basis,
    bestEstimate,
    carrying,
    firstYearInterest,
    reimbursementAsset,
  } as const satisfies ProvisionExpectation;
};

export const fa24Contrasts = {
  // 2. Single: the most likely outcome 600,000 at 60%; ÷ 1.05 = 571,428.571…; × 5% = 28,571.4285.
  single: {
    inputs: { ...fa24Inputs, mode: "single", outcomes: twoOutcomes, likelihood: "60" },
    expected: recognised("mostLikely", ["600000.00", "571428.57", "28571.43", "30000.00"]),
  },
  // 2x. Population: 600,000 × 60% + 900,000 × 40%; ÷ 1.05 = 685,714.2857…; × 5% = 34,285.7145.
  population: {
    inputs: { ...fa24Inputs, outcomes: twoOutcomes, likelihood: "60" },
    expected: recognised("expectedValue", ["720000.00", "685714.29", "34285.71", "30000.00"]),
  },
  // 3, 3′. 50 is not above 50: disclosed; 50.01 is recognised.
  disclosedAtFifty: {
    inputs: { ...fa24Inputs, likelihood: "50" },
    expected: sampleTier("disclose"),
  },
  recognisedAboveFifty: {
    inputs: { ...fa24Inputs, likelihood: "50.01" },
    expected: sampleRecognised("30000.00"),
  },
  // 4, 4′. 5 is not above 5: neither; 5.01 is disclosed.
  noneAtFive: { inputs: { ...fa24Inputs, likelihood: "5" }, expected: sampleTier("none") },
  disclosedAboveFive: {
    inputs: { ...fa24Inputs, likelihood: "5.01" },
    expected: sampleTier("disclose"),
  },
  // 5. (300,000.01 + 500,000.00) ÷ 2 = 400,000.005 → .01; ÷ 1.05 = 380,952.3904…; × 5% = 19,047.6195.
  midpoint: {
    inputs: range("300000.01", "500000.00"),
    expected: recognised("midpoint", ["400000.01", "380952.39", "19047.62", "30000.00"]),
  },
  // 6, 6′. 95 is not virtually certain; 95.01 is.
  notCertainAtNinetyFive: {
    inputs: { ...fa24Inputs, reimbursementCertainty: "95" },
    expected: sampleRecognised("0.00"),
  },
  certainAboveNinetyFive: {
    inputs: { ...fa24Inputs, reimbursementCertainty: "95.01" },
    expected: sampleRecognised("30000.00"),
  },
  // 7. R 200,000 above C: the asset is capped at C 100,000.
  capped: {
    inputs: { ...fa24Inputs, reimbursement: "200000.00", reimbursementCertainty: "100" },
    expected: sampleRecognised("100000.00"),
  },
  // 8. 105,000 ÷ 1.1³ = 78,888.0541…; × 10% = 7,888.805 → .81 away from zero.
  threeYears: {
    inputs: { ...fa24Inputs, years: "3", rate: "10" },
    expected: { ...undiscounted, carrying: "78888.05", firstYearInterest: "7888.81" },
  },
  // 9, 9′. A rate of 0 leaves C = E with no interest; so does n = 0, whatever the rate.
  zeroRate: { inputs: { ...fa24Inputs, years: "5", rate: "0" }, expected: notDiscounted },
  zeroYears: { inputs: { ...fa24Inputs, years: "0", rate: "5" }, expected: notDiscounted },
  // 10. Single: 100 and 200 both at 50%: no unique most likely outcome.
  tie: {
    inputs: {
      ...fa24Inputs,
      mode: "single",
      outcomes: [
        { amount: "100.00", probability: "50" },
        { amount: "200.00", probability: "50" },
      ],
    },
    expected: { status: "tie" },
  },
  // 11. Every field at its limit: ÷ 1.0001³⁰ = 997,004,645.026…; × 0.01% = 99,700.4645.
  largest: {
    inputs: largest,
    expected: recognised("expectedValue", [MAX, "997004645.03", "99700.46", "997004645.03"]),
  },
  // 11b. ÷ 2³⁰ = 0.9313…; × 100% = 0.93; the asset is capped at it.
  largestFullRate: {
    inputs: { ...largest, rate: "100" },
    expected: recognised("expectedValue", [MAX, "0.93", "0.93", "0.93"]),
  },
  // 12. (0.01 + 0.02) ÷ 2 = 0.015 → 0.02; ÷ 1.05 = 0.019… → 0.02; × 5% = 0.001 → 0.00.
  smallestMidpoint: {
    inputs: range("0.01", "0.02"),
    expected: recognised("midpoint", ["0.02", "0.02", "0.00", "0.02"]),
  },
} as const satisfies Record<string, ProvisionContrast>;

/** 13, 13′ and one each of `invalid` and `too_large`; the codes are the contract's. */
export const fa24FieldErrors = {
  // 13. Probabilities 80 / 15 / 4 add up to 99; 31 years; a likelihood over 100.
  sumYearsLikelihood: {
    ...fa24Inputs,
    outcomes: [fa24Outcomes[0], fa24Outcomes[1], { ...fa24Outcomes[2], probability: "4" }],
    years: "31",
    likelihood: "100.01",
  },
  // 13′. A lower bound above the upper one.
  order: range("500000.00", "300000.00"),
  invalidRate: { ...fa24Inputs, rate: "5.001" },
  tooLargeReimbursement: { ...fa24Inputs, reimbursement: "1000000000.00" },
} as const satisfies Record<string, ProvisionSampleInputs>;
