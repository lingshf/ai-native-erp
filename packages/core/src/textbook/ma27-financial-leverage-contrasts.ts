// MA-27 (FAMA-65, D1258): the task book's contrasts b–h, p0, p0t, t0 and x0, every figure by hand
// and checked by the integer-cent script design/tasks/FAMA-65-evidence/recompute-fama65.py (D841,
// rule 34). The rounding and width edges are in ma27-financial-leverage-edges.ts.
import type { FinancialLeverageContrast } from "./financial-leverage-types.ts";
import { ma27Contrast } from "./ma27-financial-leverage.ts";

export const ma27Contrasts = {
  // b. EBIT equals EBIT*: both plans give the same EPS.
  indifferent: ma27Contrast({ fixedOperatingCost: "1500000.00" }, ["indifferent", "both"], {
    figures: "1500000.00 2.00 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.7500 1.25 2.50",
    debtPlan: "400000.00 1000000 0.7500 1.50 3.00",
  }),
  // c. EBIT below EBIT*: new shares give the higher EPS.
  equity: ma27Contrast({ fixedOperatingCost: "1700000.00" }, ["equity", "both"], {
    figures: "1300000.00 2.31 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.6250 1.30 3.00",
    debtPlan: "400000.00 1000000 0.6000 1.63 3.75",
  }),
  // c+. EBIT = EBIT* + 0.01: debt, both EPS show as 0.7500.
  justAbove: ma27Contrast({ fixedOperatingCost: "1499999.99" }, ["debt", "both", "eps"], {
    figures: "1500000.01 2.00 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.7500 1.25 2.50",
    debtPlan: "400000.00 1000000 0.7500 1.50 3.00",
  }),
  // c−. EBIT = EBIT* − 0.01: equity, both EPS show as 0.7500.
  justBelow: ma27Contrast({ fixedOperatingCost: "1500000.01" }, ["equity", "both", "eps"], {
    figures: "1499999.99 2.00 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.7500 1.25 2.50",
    debtPlan: "400000.00 1000000 0.7500 1.50 3.00",
  }),
  // d. Plan B's financial leverage is not applicable, its EPS negative.
  debtNotApplicable: ma27Contrast({ fixedOperatingCost: "2600000.00" }, ["equity", "equityOnly"], {
    figures: "400000.00 7.50 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.0625 4.00 30.00",
    debtPlan: "400000.00 1000000 -0.0750 - -",
  }),
  // e. EBIT = a_B: plan B is still not applicable.
  debtAtEdge: ma27Contrast({ fixedOperatingCost: "2500000.00" }, ["equity", "equityOnly"], {
    figures: "500000.00 6.00 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.1250 2.50 15.00",
    debtPlan: "400000.00 1000000 0.0000 - -",
  }),
  // e+. One cent above a_B: plan B applies.
  debtJustApplicable: ma27Contrast({ fixedOperatingCost: "2499999.99" }, ["equity", "both"], {
    figures: "500000.01 6.00 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.1250 2.50 15.00",
    debtPlan: "400000.00 1000000 0.0000 50000001.00 300000000.00",
  }),
  // f. EBIT = a_A: neither plan applies.
  neitherAtEdge: ma27Contrast({ fixedOperatingCost: "2700000.00" }, ["equity", "neither"], {
    figures: "300000.00 10.00 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.0000 - -",
    debtPlan: "400000.00 1000000 -0.1500 - -",
  }),
  // f+. One cent above a_A: plan A applies.
  equityJustApplicable: ma27Contrast(
    { fixedOperatingCost: "2699999.99" },
    ["equity", "equityOnly"],
    {
      figures: "300000.01 10.00 1500000.00 0.7500",
      equityPlan: "200000.00 1200000 0.0000 30000001.00 300000000.00",
      debtPlan: "400000.00 1000000 -0.1500 - -",
    },
  ),
  // g. Neither plan applies; both EPS are negative.
  neither: ma27Contrast({ fixedOperatingCost: "2900000.00" }, ["equity", "neither"], {
    figures: "100000.00 30.00 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 -0.1250 - -",
    debtPlan: "400000.00 1000000 -0.3000 - -",
  }),
  // p0. No preferred dividends.
  noPreferred: ma27Contrast({ preferredDividend: "0.00" }, ["debt", "both"], {
    figures: "1600000.00 1.88 1400000.00 0.7500",
    equityPlan: "200000.00 1200000 0.8750 1.14 2.14",
    debtPlan: "400000.00 1000000 0.9000 1.33 2.50",
  }),
  // p0t. No preferred dividends and no tax: EBIT* is unchanged.
  noPreferredNoTax: ma27Contrast({ preferredDividend: "0.00", taxRate: "0.00" }, ["debt", "both"], {
    figures: "1600000.00 1.88 1400000.00 1.0000",
    equityPlan: "200000.00 1200000 1.1667 1.14 2.14",
    debtPlan: "400000.00 1000000 1.2000 1.33 2.50",
  }),
  // t0. No tax: the preferred dividends are no longer grossed up.
  noTax: ma27Contrast({ taxRate: "0.00" }, ["debt", "both"], {
    figures: "1600000.00 1.88 1475000.00 1.0000",
    equityPlan: "200000.00 1200000 1.1042 1.21 2.26",
    debtPlan: "400000.00 1000000 1.1250 1.42 2.67",
  }),
  // x0. No fixed costs, interest or preferred dividends.
  noFixedCharges: ma27Contrast(
    { fixedOperatingCost: "0.00", existingInterest: "0.00", preferredDividend: "0.00" },
    ["debt", "both"],
    {
      figures: "3000000.00 1.00 1200000.00 0.7500",
      equityPlan: "0.00 1200000 1.8750 1.00 1.00",
      debtPlan: "200000.00 1000000 2.1000 1.07 1.07",
    },
  ),
  // h. Plan A's total leverage 2.14 is not DOL × DFL shown, 2.13.
  productDiffers: ma27Contrast({ fixedOperatingCost: "1300000.00" }, ["debt", "both"], {
    figures: "1700000.00 1.76 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.8750 1.21 2.14",
    debtPlan: "400000.00 1000000 0.9000 1.42 2.50",
  }),
} satisfies Record<string, FinancialLeverageContrast>;
