import { z } from "zod";
import { economicValueAddedFieldIssues } from "./economic-value-added.ts";

// FAMA-57 (D1213 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the eight inputs as decimal text; the page's own field rules (the 20-character limit
// and capital_not_positive included) then run on them, so the schema accepts exactly the text the
// page accepts.
const text = z.string();

/** The eight inputs as text, then the page's own field rules. */
export const economicValueAddedInputSchema = z
  .strictObject({
    netProfit: text,
    interest: text,
    rdAdjust: text,
    taxRate: text,
    equity: text,
    debt: text,
    construction: text,
    costRate: text,
  })
  .superRefine((input, context) => {
    for (const { path, code } of economicValueAddedFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [...path], message: code });
    }
  });
