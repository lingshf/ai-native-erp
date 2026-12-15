import { z } from "zod";
import { optimalCashBalanceFieldIssues } from "./optimal-cash-balance.ts";

// FAMA-61 (D1233 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the four inputs as decimal text; the page's own field rules (the 20-character limit
// included) then run on them, so the schema accepts exactly the text the page accepts.
const text = z.string();

/** The four inputs as text, then the page's own field rules. */
export const optimalCashBalanceInputSchema = z
  .strictObject({
    cashRequirement: text,
    conversionCost: text,
    opportunityRate: text,
    currentBalance: text,
  })
  .superRefine((input, context) => {
    for (const { path, code } of optimalCashBalanceFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [...path], message: code });
    }
  });
