// MA-20 (FAMA-49, D1142): the economic order quantity sample shape. Quantities are whole-number
// strings, costs decimal strings with two places. The textbook layer cannot import contracts, so
// these mirror contracts/economic-order-quantity.ts and -calc.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface EconomicOrderQuantitySampleInputs {
  readonly demand: string;
  readonly orderCost: string;
  readonly holdingCost: string;
  readonly workingDays: string;
  readonly leadDays: string;
  readonly safetyStock: string;
  readonly customQuantity?: string;
}

export interface EconomicOrderQuantityCustomExpectation {
  readonly orderingCost: string;
  readonly holdingCost: string;
  readonly total: string;
  readonly extra: string;
}
/** Exactly the keys of the result, in order (D1142 ④ plus the page's Q* and candidates). */
export interface EconomicOrderQuantityExpectation {
  readonly status: "ok";
  readonly star: string;
  readonly candidates: readonly string[];
  readonly quantity: string;
  readonly orders: string;
  readonly orderingCost: string;
  readonly holdingCost: string;
  readonly safetyStockCost: string;
  readonly total: string;
  readonly leadDemand: string;
  readonly reorderPoint: string;
  readonly custom?: EconomicOrderQuantityCustomExpectation;
}
export interface EconomicOrderQuantityContrast {
  readonly inputs: EconomicOrderQuantitySampleInputs;
  readonly expected: EconomicOrderQuantityExpectation;
}
export interface EconomicOrderQuantityScenario extends EconomicOrderQuantityContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
