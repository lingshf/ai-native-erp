import { z } from "zod";
import { economicOrderQuantityFieldIssues } from "./economic-order-quantity.ts";

// FAMA-49 (D1142 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the inputs: page state (focus, sample, field errors, the result) never travels.
const text = z.string().max(20);
/** The six inputs, the optional custom quantity, then the page's own field rules. */
export const economicOrderQuantityInputSchema = z
  .strictObject({
    demand: text,
    orderCost: text,
    holdingCost: text,
    workingDays: text,
    leadDays: text,
    safetyStock: text,
    customQuantity: text.optional(),
  })
  .superRefine((input, context) => {
    for (const { path, code } of economicOrderQuantityFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
