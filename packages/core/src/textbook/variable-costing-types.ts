// MA-16 (FAMA-39, D1090): the variable costing sample shape. Decimal strings, two places. The
// textbook layer cannot import contracts, so these mirror contracts/variable-costing.ts and
// -figures.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface VariableCostingSampleInputs {
  readonly unitPrice: string;
  readonly unitVariableProductionCost: string;
  readonly fixedManufacturingOverhead: string;
  readonly unitVariableSellingAdmin: string;
  readonly fixedSellingAdmin: string;
  readonly beginningUnits: string;
  readonly beginningFixedOverheadPerUnit: string;
  readonly productionUnits: string;
  readonly salesUnits: string;
}
export interface VariableStatementExpectation {
  readonly revenue: string;
  readonly variableCostOfGoodsSold: string;
  readonly variableSellingAdmin: string;
  readonly contributionMargin: string;
  readonly fixedManufacturingOverhead: string;
  readonly fixedSellingAdmin: string;
  readonly operatingProfit: string;
}
export interface AbsorptionStatementExpectation {
  readonly revenue: string;
  readonly costOfGoodsSold: string;
  readonly grossProfit: string;
  readonly variableSellingAdmin: string;
  readonly fixedSellingAdmin: string;
  readonly operatingProfit: string;
}
/** Exactly the keys of the result, in order (D1090). */
export interface VariableCostingExpectation {
  readonly status: "ok";
  readonly variableCosting: VariableStatementExpectation;
  readonly absorptionCosting: AbsorptionStatementExpectation;
  readonly endingInventory: {
    readonly units: number;
    readonly fromBeginning: number;
    readonly fromCurrent: number;
  };
  readonly unitFixedOverheadShown: string;
  readonly beginningFixed: string;
  readonly endingFixed: string;
  readonly releasedFixed: string;
  readonly retainedCurrentFixed: string;
  readonly difference: string;
  readonly direction: "absorptionHigher" | "equal" | "variableHigher";
}
export interface VariableCostingContrast {
  readonly inputs: VariableCostingSampleInputs;
  readonly expected: VariableCostingExpectation;
}
export interface VariableCostingScenario extends VariableCostingContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
