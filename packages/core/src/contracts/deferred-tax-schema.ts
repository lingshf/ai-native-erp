import { z } from "zod";
import { DEFERRED_TAX_MAX_ROWS, deferredTaxFieldIssues } from "./deferred-tax.ts";

// FAMA-28 (D1025): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
const row = z.strictObject({
  item: text,
  openingCarrying: text,
  openingTaxBase: text,
  closingCarrying: text,
  closingTaxBase: text,
});
/** Exactly these fields, 1–5 rows, each by `deferredTaxFieldIssues`. A `result` sent along fails as unknown. */
export const deferredTaxInputSchema = z
  .strictObject({
    taxRate: text,
    accountingProfit: text,
    nonDeductibleExpenses: text,
    exemptIncome: text,
    items: z.array(row).min(1).max(DEFERRED_TAX_MAX_ROWS),
  })
  .superRefine((inputs, context) => {
    for (const { row: at, field = "", code } of deferredTaxFieldIssues(inputs))
      context.addIssue({
        code: "custom",
        path: at === undefined ? [field] : ["items", at - 1, field],
        message: code,
      });
  });
