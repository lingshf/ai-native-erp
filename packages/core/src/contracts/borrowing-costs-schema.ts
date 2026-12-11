import { z } from "zod";
import {
  borrowingCostsFieldIssues,
  MAX_EXPENDITURES,
  MAX_GENERAL_ROWS,
} from "./borrowing-costs.ts";

// FAMA-50 (D1149 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the inputs: page state (focus, the sample loaded, field errors, the result) never
// travels, and an interruption is either all three of its keys or null.
const text = z.string().max(20);

/** The period, an interruption or null, the three groups, then the page's own field rules. */
export const borrowingCostsInputSchema = z
  .strictObject({
    start: text,
    end: text,
    interruption: z.strictObject({ from: text, to: text, abnormal: z.boolean() }).nullable(),
    specific: z.strictObject({ principal: text, rate: text, idleYield: text }),
    general: z.array(z.strictObject({ principal: text, rate: text })).max(MAX_GENERAL_ROWS),
    expenditures: z
      .array(z.strictObject({ month: text, amount: text }))
      .min(1)
      .max(MAX_EXPENDITURES),
  })
  .superRefine((input, context) => {
    for (const { path, code } of borrowingCostsFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
