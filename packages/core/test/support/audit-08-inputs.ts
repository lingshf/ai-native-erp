// AUDIT-08 (D1158): the counterexample inputs of the task book's section 2, one per claim value,
// shared by the claims tests (core), the ✦ demo and length tests (infra) and the page test (web).
import type { InvestmentCenterInputs } from "@erp/core/contracts/investment-center";
import type { KeepOrDropInputs } from "@erp/core/contracts/keep-or-drop";
import type { MakeOrBuyInputs } from "@erp/core/contracts/make-or-buy";
import type { ProcessCostingInputs } from "@erp/core/contracts/process-costing";
import type { ProductMixInputs } from "@erp/core/contracts/product-mix";
import type { SpecialOrderInputs } from "@erp/core/contracts/special-order";
import {
  ma9SpecialOrder,
  ma10MakeOrBuy,
  ma11KeepOrDrop,
  ma12ProductMix,
  ma13Contrasts,
} from "@erp/core/textbook";

/** MA8-1/2: nothing open at the start, so both methods cost 40.00 a unit and allocate alike. */
export const processCostingNoOpening: ProcessCostingInputs = {
  openingUnits: "0",
  openingCompletion: "0",
  openingMaterials: "0",
  openingConversion: "0",
  unitsStarted: "1000",
  unitsCompleted: "800",
  endingCompletion: "50",
  currentMaterials: "20000.00",
  currentConversion: "18000.00",
};

/** MA8-1/2: units open, but this month costs exactly what they carried: 20.00 a unit both ways. */
export const processCostingExactTie: ProcessCostingInputs = {
  openingUnits: "100",
  openingCompletion: "50",
  openingMaterials: "1000",
  openingConversion: "500",
  unitsStarted: "900",
  unitsCompleted: "800",
  endingCompletion: "50",
  currentMaterials: "9000",
  currentConversion: "8500",
};

/** MA8-3: the cost elements differ by method (10.10/9.90 against 10.00/10.00) but sum to 20.00. */
export const processCostingElementsCancel: ProcessCostingInputs = {
  ...processCostingExactTie,
  openingMaterials: "1100",
  openingConversion: "400",
  currentConversion: "9500",
  unitsCompleted: "1000",
};

/** MA8-2: both completed totals show 16000.01, yet they differ by about 0.002 unrounded. */
export const processCostingRoundedTie: ProcessCostingInputs = {
  ...processCostingExactTie,
  openingMaterials: "1000.01",
};

/** MA9-3: the displaced regular sales earn exactly no margin. */
export const specialOrderZeroOpportunity: SpecialOrderInputs = {
  ...ma9SpecialOrder.inputs,
  regularPrice: "180.00",
};

const makeOrBuy = (changes: Partial<MakeOrBuyInputs>): MakeOrBuyInputs => ({
  ...ma10MakeOrBuy.inputs,
  ...changes,
});
/** MA10-2, one input per full-cost gap: allocated, opportunity cost only, none. */
export const makeOrBuyGaps = {
  allocated: makeOrBuy({ allocatedFixedCost: "30000.00" }),
  opportunityOnly: makeOrBuy({ allocatedFixedCost: "0.00" }),
  none: makeOrBuy({
    allocatedFixedCost: "0.00",
    idleCapacityIncome: "0.00",
    purchasePrice: "77.14",
  }),
} as const;

const keepOrDrop = (allocatedFixedCost: string): KeepOrDropInputs => ({
  ...ma11KeepOrDrop.inputs,
  allocatedFixedCost,
});
/** MA11-2/3: nothing allocated (operating profit 50562.50), and exactly enough to break even. */
export const keepOrDropNoAllocation = keepOrDrop("0.00");
export const keepOrDropBreakEven = keepOrDrop("50562.50");

/** MA12-1: hours enough for all demand, none idle, so the resource limits nothing. */
export const productMixExactCapacity: ProductMixInputs = {
  ...ma12ProductMix.inputs,
  capacity: "1900.00",
};

/** MA13-2: the project breaks even exactly, and one that shows 0.00 but gains 0.0015. */
export const investmentCenterBreaksEven: InvestmentCenterInputs =
  ma13Contrasts.residualIncomeZero.inputs;
export const investmentCenterRoundsToZero: InvestmentCenterInputs = {
  ...investmentCenterBreaksEven,
  projectInvestment: "299999.99",
};
