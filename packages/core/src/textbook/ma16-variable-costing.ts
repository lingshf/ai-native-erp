// MA-16 (FAMA-39, D1090): variable costing against absorption costing. A product sells at 50.00
// with a variable production cost of 20.00; the period makes 10,000 units, sells 8,000 and starts
// with none, so 2,000 units carry 24,000.00 of the period's 120,000.00 fixed overhead forward and
// absorption costing reports 24,000.00 more profit. Own data in the style of textbook examples;
// every expected value is a hand-calculated constant, never computed by the system under test (D841).
import type {
  AbsorptionStatementExpectation,
  VariableCostingSampleInputs,
  VariableCostingScenario,
  VariableStatementExpectation,
} from "./variable-costing-types.ts";

/** The contribution format: revenue, variable COGS, variable S&A, contribution, F, fixed S&A, profit. */
export const variableStatement = ([
  revenue = "",
  variableCostOfGoodsSold = "",
  variableSellingAdmin = "",
  contributionMargin = "",
  fixedManufacturingOverhead = "",
  fixedSellingAdmin = "",
  operatingProfit = "",
]: readonly string[]): VariableStatementExpectation => ({
  revenue,
  variableCostOfGoodsSold,
  variableSellingAdmin,
  contributionMargin,
  fixedManufacturingOverhead,
  fixedSellingAdmin,
  operatingProfit,
});
/** The functional format: revenue, COGS, gross profit, variable S&A, fixed S&A, profit. */
export const absorptionStatement = ([
  revenue = "",
  costOfGoodsSold = "",
  grossProfit = "",
  variableSellingAdmin = "",
  fixedSellingAdmin = "",
  operatingProfit = "",
]: readonly string[]): AbsorptionStatementExpectation => ({
  revenue,
  costOfGoodsSold,
  grossProfit,
  variableSellingAdmin,
  fixedSellingAdmin,
  operatingProfit,
});
/** Ending units, from beginning inventory, from the period's production. */
export const ending = (units: number, fromBeginning: number, fromCurrent: number) => ({
  units,
  fromBeginning,
  fromCurrent,
});

export const ma16Inputs: VariableCostingSampleInputs = {
  unitPrice: "50.00",
  unitVariableProductionCost: "20.00",
  fixedManufacturingOverhead: "120000.00",
  unitVariableSellingAdmin: "3.00",
  fixedSellingAdmin: "40000.00",
  beginningUnits: "0",
  beginningFixedOverheadPerUnit: "0.00",
  productionUnits: "10000",
  salesUnits: "8000",
};

export const ma16VariableCosting: VariableCostingScenario = {
  id: "MA-16",
  title: "变动成本法与完全成本法 / Variable and absorption costing",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["6 Variable and Absorption Costing"] },
    { book: "renda-guanli", chapters: ["变动成本法"] },
    { book: "cpa-caiwu-chengben", chapters: ["变动成本法"] },
  ],
  inputs: ma16Inputs,
  expected: {
    status: "ok",
    // 8,000 × 50 / × 20 / × 3; 400,000 − 160,000 − 24,000; 216,000 − 120,000 − 40,000
    variableCosting: variableStatement([
      "400000.00",
      "160000.00",
      "24000.00",
      "216000.00",
      "120000.00",
      "40000.00",
      "56000.00",
    ]),
    // 160,000 + 120,000 − 24,000; 400,000 − 256,000; 144,000 − 24,000 − 40,000
    absorptionCosting: absorptionStatement([
      "400000.00",
      "256000.00",
      "144000.00",
      "24000.00",
      "40000.00",
      "80000.00",
    ]),
    endingInventory: ending(2000, 0, 2000),
    unitFixedOverheadShown: "12.0000", // 120,000 / 10,000, shown only
    beginningFixed: "0.00",
    endingFixed: "24000.00", // 120,000 × 2,000 / 10,000
    releasedFixed: "0.00",
    retainedCurrentFixed: "24000.00",
    difference: "24000.00", // 80,000 − 56,000 = 24,000 − 0
    direction: "absorptionHigher",
  },
};

/** The sample with some inputs changed. */
export const ma16With = (
  changes: Partial<VariableCostingSampleInputs>,
): VariableCostingSampleInputs => ({ ...ma16Inputs, ...changes });
