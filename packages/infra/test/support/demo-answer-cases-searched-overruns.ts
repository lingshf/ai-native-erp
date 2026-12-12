// AUDIT-13 (D1165 ④): the two inputs the claim-preserving search found over the limit on the
// baseline (en teaching 1217 and 1211 characters), kept as fixed regressions of the length guard.
import {
  type AiInterpretContext,
  calculateDeferredTax,
  calculateInventoryCosting,
  type DeferredTaxInputs,
  type InventoryCostingInputs,
} from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

const fa8Overrun: InventoryCostingInputs = {
  openingQuantity: "99999999",
  openingUnitCost: "5530911399.94",
  movements: [
    { label: "3/5", kind: "purchase", quantity: "999999999", unitCost: "999999999999.97" },
    { label: "3/10", kind: "issue", quantity: "943989721", unitCost: "" },
    { label: "3/18", kind: "purchase", quantity: "9", unitCost: "0.49" },
    { label: "3/25", kind: "issue", quantity: "999", unitCost: "" },
  ],
  salesRevenue: "93.90",
};

const fa11Overrun: DeferredTaxInputs = {
  taxRate: "44.19",
  accountingProfit: "5349588.82",
  nonDeductibleExpenses: "863298221.91",
  exemptIncome: "10.99",
  items: [
    {
      item: "receivable",
      openingCarrying: "999999999.99",
      openingTaxBase: "0.99",
      closingCarrying: "795476.29",
      closingTaxBase: "403243042.73",
    },
  ],
};

const searched = (name: string, scope: string, inputs: unknown, result: unknown): AnswerCase => ({
  name,
  context: { scope, teaching: true, language: "zh", inputs, result } as AiInterpretContext,
});

export const searchedOverrunAnswerCases: readonly AnswerCase[] = [
  searched(
    "FA-8 searched overrun",
    "inventoryCosting",
    fa8Overrun,
    calculateInventoryCosting(fa8Overrun),
  ),
  searched("FA-11 searched overrun", "deferredTax", fa11Overrun, calculateDeferredTax(fa11Overrun)),
];
