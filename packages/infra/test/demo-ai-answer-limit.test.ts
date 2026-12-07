import type { AiInterpretContext } from "@erp/core/application";
import {
  aiInterpretLimits,
  calculateActivityCosting,
  calculateBadDebtAllowance,
  calculateBankReconciliation,
  calculateInventoryCosting,
  calculateMakeOrBuy,
  calculateProcessCosting,
  calculateSpecialOrder,
} from "@erp/core/application";
import {
  fa6BankReconciliation,
  fa7BadDebtAllowance,
  fa7Contrasts,
  fa8Contrasts,
  fa8InventoryCosting,
  ma7ActivityCosting,
  ma8ProcessCosting,
  ma9Contrasts,
  ma9SpecialOrder,
  ma10Contrasts,
  ma10MakeOrBuy,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";

// The interpret service rejects an answer over `aiInterpretLimits.answer` characters as unusable
// (ai-interpret.ts), so every calculator scope's demo answer, with the accounting principles
// appended in teaching mode, must fit in both languages: the v0.31.0 dry run's FA-8 en answer did
// not.
type Sample = { scope: string; inputs: unknown; result: unknown };
const sample = <I, R>(scope: string, calculate: (inputs: I) => R, inputs: I): Sample => ({
  scope,
  inputs,
  result: calculate(inputs),
});
const samples: Record<string, Sample> = {
  "MA-7": sample("activityCosting", calculateActivityCosting, ma7ActivityCosting.inputs),
  "FA-6": sample("bankReconciliation", calculateBankReconciliation, fa6BankReconciliation.inputs),
  "MA-8": sample("processCosting", calculateProcessCosting, ma8ProcessCosting.inputs),
  "FA-7": sample("badDebtAllowance", calculateBadDebtAllowance, fa7BadDebtAllowance.inputs),
  ...Object.fromEntries(
    Object.entries(fa7Contrasts).map(([name, { inputs }]) => [
      `FA-7 ${name}`,
      sample("badDebtAllowance", calculateBadDebtAllowance, inputs),
    ]),
  ),
  "MA-9": sample("specialOrder", calculateSpecialOrder, ma9SpecialOrder.inputs),
  ...Object.fromEntries(
    Object.entries(ma9Contrasts).map(([name, { inputs }]) => [
      `MA-9 ${name}`,
      sample("specialOrder", calculateSpecialOrder, inputs),
    ]),
  ),
  "FA-8": sample("inventoryCosting", calculateInventoryCosting, fa8InventoryCosting.inputs),
  ...Object.fromEntries(
    Object.entries(fa8Contrasts).map(([name, { inputs }]) => [
      `FA-8 ${name}`,
      sample("inventoryCosting", calculateInventoryCosting, inputs),
    ]),
  ),
  // The largest figures the inventoryCosting contract accepts (D900): 21-digit amounts.
  "FA-8 at the input bounds": sample("inventoryCosting", calculateInventoryCosting, {
    ...fa8InventoryCosting.inputs,
    openingQuantity: "1000000000",
    openingUnitCost: "1000000000000.00",
  }),
  "MA-10": sample("makeOrBuy", calculateMakeOrBuy, ma10MakeOrBuy.inputs),
  ...Object.fromEntries(
    Object.entries(ma10Contrasts).map(([name, { inputs }]) => [
      `MA-10 ${name}`,
      sample("makeOrBuy", calculateMakeOrBuy, inputs),
    ]),
  ),
};

describe("calculator demo answers fit the interpret answer limit", () => {
  for (const [name, { scope, inputs, result }] of Object.entries(samples))
    for (const language of ["zh", "en"] as const)
      it(`${name} (${scope}) ${language}, teaching on`, () => {
        const context = { scope, teaching: true, language, inputs, result } as AiInterpretContext;
        expect(demoInterpretAnswer(context).length).toBeLessThanOrEqual(aiInterpretLimits.answer);
      });
});
