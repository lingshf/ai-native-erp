// FA-26 (FAMA-52, D1173): an asset-related government grant. Equipment costing 1,200,000.00 with no
// residual value is depreciated straight-line over 10 years and a grant of 600,000.00 comes with
// it. Gross method: depreciation 1,200,000 / 10 = 120,000.00 a year and the deferred income
// released 600,000 / 10 = 60,000.00 a year, a net 60,000.00; net method: (1,200,000 − 600,000) /
// 10 = 60,000.00 a year. Own data in the style of textbook examples; every expected value is a
// hand-calculated constant checked by an exact-fraction script, never computed by the system
// under test (D841).
import type {
  GovernmentGrantSampleColumns,
  GovernmentGrantSampleInputs,
  GovernmentGrantScenario,
} from "./government-grant-types.ts";

export const fa26Inputs = {
  cost: "1200000.00",
  residual: "0",
  life: "10",
  grant: "600000.00",
} as const satisfies GovernmentGrantSampleInputs;

/** The sample with some fields changed; the contrasts and the tests change only what they say. */
export const withFa26 = (
  change: Partial<GovernmentGrantSampleInputs>,
): GovernmentGrantSampleInputs => ({ ...fa26Inputs, ...change });

/** Four columns in the order the page and the context show them. */
export const fa26Columns = (
  grossDepreciation: string,
  release: string,
  grossNet: string,
  netDepreciation: string,
): GovernmentGrantSampleColumns => ({ grossDepreciation, release, grossNet, netDepreciation });

export const fa26GovernmentGrant: GovernmentGrantScenario = {
  id: "FA-26",
  title: "与资产相关的政府补助 / Government grants related to assets",
  source: "自编，仿教材例题风格",
  references: [
    { book: "cpa-kuaiji", chapters: ["政府补助"] },
    { book: "openstax-fa", chapters: ["11 Long-Term Assets"] },
  ],
  inputs: fa26Inputs,
  expected: {
    firstYear: fa26Columns("120000.00", "60000.00", "60000.00", "60000.00"),
    totals: fa26Columns("1200000.00", "600000.00", "600000.00", "600000.00"),
    years: 10,
    differences: [],
    claims: {
      effect: "sameEveryYear",
      coverage: "partial",
      firstDifferentYear: null,
      differentYears: 0,
      grossNegative: "none",
      firstNegativeYear: null,
      negativeYears: 0,
    },
  },
};

/** Cases 7–9 and a cost of three places: one field error each, by the code it must carry. */
export const fa26FieldErrors = {
  grantExceeds: withFa26({ residual: "200000.00", grant: "1000000.01" }),
  residualNotBelowCost: withFa26({ residual: "1200000.00" }),
  noLife: withFa26({ life: "0" }),
  longLife: withFa26({ life: "51" }),
  fractionOfAYear: withFa26({ life: "2.5" }),
  threePlaces: withFa26({ cost: "1.234" }),
} as const satisfies Record<string, GovernmentGrantSampleInputs>;
