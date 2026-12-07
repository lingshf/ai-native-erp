// FAMA-20 (D957): the calculator scopes' disclosures by language, one file each, so
// interpret-labels.ts takes them in with one line per language and stays within 250 lines. Later
// calculator scopes append here.
import { inventoryCostingInterpretLabels } from "./interpret-labels-inventory-costing.ts";
import { specialOrderInterpretLabels } from "./interpret-labels-special-order.ts";

export const calculatorInterpretLabels = {
  zh: {
    specialOrder: specialOrderInterpretLabels.zh,
    inventoryCosting: inventoryCostingInterpretLabels.zh,
  },
  en: {
    specialOrder: specialOrderInterpretLabels.en,
    inventoryCosting: inventoryCostingInterpretLabels.en,
  },
} as const;
