// MA-43 (FAMA-93, D1348): the safety stock sample shape. Costs, orders, probabilities and shown
// values are text with at most two places; demand levels are whole. The textbook layer cannot
// import contracts, so these mirror contracts/safety-stock-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the thirteen inputs, in Tab order: orders and costs, then each demand with its %. */
export interface SafetyStockSampleInputs {
  readonly ordersPerYear: string;
  readonly stockoutCostPerUnit: string;
  readonly carryingCostPerUnit: string;
  readonly demand1: string;
  readonly probability1: string;
  readonly demand2: string;
  readonly probability2: string;
  readonly demand3: string;
  readonly probability3: string;
  readonly demand4: string;
  readonly probability4: string;
  readonly demand5: string;
  readonly probability5: string;
}

/** One row of the options table: safety stock, its reorder point, shortage and three costs. */
export interface SafetyStockSampleOption {
  readonly safetyStock: string;
  readonly reorderPoint: string;
  readonly expectedShortage: string;
  readonly stockoutCost: string;
  readonly carryingCost: string;
  readonly totalCost: string;
}

/** The two claims (D1348 ⑤), each judged on the lowest option's exact values. */
export interface SafetyStockSampleClaims {
  readonly safetyStock: "positive" | "none";
  readonly stockout: "remaining" | "none";
}

/** What a case fixes: the mean, every option, the lowest (first of the least totals) and claims. */
export interface SafetyStockExpectation {
  readonly meanDemand: string;
  readonly options: readonly SafetyStockSampleOption[];
  readonly lowestIndex: number;
  readonly lowest: SafetyStockSampleOption;
  readonly tie: boolean;
  readonly claims: SafetyStockSampleClaims;
}

export interface SafetyStockContrast {
  readonly inputs: SafetyStockSampleInputs;
  readonly expected: SafetyStockExpectation;
}
export interface SafetyStockScenario extends SafetyStockContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface SafetyStockIssueCase {
  readonly inputs: SafetyStockSampleInputs;
  readonly issues: readonly string[];
}
