// FA-27 (FAMA-54, D1183): investment property under the cost model and the fair value model. An
// office building bought to let costs 10,000,000.00 with no residual value and a 20-year life;
// its fair value at the end of years 1–3 is 10,600,000.00, 10,300,000.00 and 11,200,000.00. Cost
// model: 10,000,000 / 20 = 500,000.00 a year, a carrying amount of 8,500,000.00 after year 3;
// fair value model: changes of +600,000.00, −300,000.00 and +900,000.00, so the cumulative
// difference is 11,200,000 − 8,500,000 = 2,700,000.00. Own data in the style of textbook examples
// (CPA 会计's investment property chapter; IAS 40 for the two measurements only); every expected
// value is a hand-calculated constant checked by an exact-fraction script, never computed by the
// system under test (D841).
import type {
  InvestmentPropertyExpectation,
  InvestmentPropertySampleClaims,
  InvestmentPropertySampleInputs,
  InvestmentPropertyScenario,
} from "./investment-property-types.ts";

export const fa27Inputs = {
  cost: "10000000.00",
  residual: "0",
  life: "20",
  fairValues: ["10600000.00", "10300000.00", "11200000.00"],
} as const satisfies InvestmentPropertySampleInputs;

/** The sample with some fields changed; the contrasts and the tests change only what they say. */
export const withFa27 = (
  change: Partial<InvestmentPropertySampleInputs>,
): InvestmentPropertySampleInputs => ({ ...fa27Inputs, ...change });

/** No fair value falls. */
export const fa27NoLoss = { fvLoss: "none", firstLossYear: null, lossYears: 0 } as const;
/** The fair value falls in `years` years from year `first`. */
export const fa27Loss = (first: number, years: number) =>
  ({ fvLoss: "some", firstLossYear: first, lossYears: years }) as const;

/** A result from its yearly columns: the totals follow, the end is given, the claims too. */
export function fa27Expectation(
  years: Pick<InvestmentPropertyExpectation, "depreciation" | "changes" | "differences">,
  totals: InvestmentPropertyExpectation["totals"],
  end: InvestmentPropertyExpectation["end"],
  claims: InvestmentPropertySampleClaims,
): InvestmentPropertyExpectation {
  return { ...years, totals, end, claims };
}

export const fa27InvestmentProperty: InvestmentPropertyScenario = {
  id: "FA-27",
  title: "投资性房地产的后续计量 / Investment property: cost model and fair value model",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["投资性房地产"] }],
  inputs: fa27Inputs,
  expected: fa27Expectation(
    {
      depreciation: ["500000.00", "500000.00", "500000.00"],
      changes: ["600000.00", "-300000.00", "900000.00"],
      differences: ["1100000.00", "200000.00", "1400000.00"],
    },
    { costDepreciation: "1500000.00", fairValueChange: "1200000.00", difference: "2700000.00" },
    { costCarrying: "8500000.00", fairValue: "11200000.00" },
    { cumulative: "fvHigher", ...fa27Loss(2, 1) },
  ),
};

/** Cases 8–9's wire inputs: one field error each; m's own errors are the page's form (case 7). */
export const fa27FieldErrors = {
  residualNotBelowCost: withFa27({ residual: "10000000.00" }),
  threePlaces: withFa27({ fairValues: ["1.234", "10300000.00", "11200000.00"] }),
  noLife: withFa27({ life: "0" }),
  longLife: withFa27({ life: "51" }),
} as const satisfies Record<string, InvestmentPropertySampleInputs>;
