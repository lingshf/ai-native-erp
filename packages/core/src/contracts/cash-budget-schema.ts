import { z } from "zod";
import { cashBudgetFieldIssues } from "./cash-budget.ts";

// FAMA-47 (D1136 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the inputs: page state (focus, sample, field errors) never travels.
const text = z.string().max(20);
const quarterly = z.tuple([text, text, text, text]);
/** Four quarters of each quarterly field, the single fields, then the page's own field rules. */
export const cashBudgetInputSchema = z
  .strictObject({
    sales: quarterly,
    collectRate: text,
    openingReceivables: text,
    purchaseRate: text,
    payRate: text,
    openingPayables: text,
    otherExpenses: quarterly,
    capitalSpending: quarterly,
    dividends: quarterly,
    openingCash: text,
    minimumCash: text,
    borrowUnit: text,
    interestRate: text,
  })
  .superRefine((input, context) => {
    for (const { path, code } of cashBudgetFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
