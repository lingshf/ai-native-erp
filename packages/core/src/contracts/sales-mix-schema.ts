import { z } from "zod";
import { salesMixFieldIssues } from "./sales-mix.ts";

// FAMA-53 (D1174 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the inputs: `targetProfit` must be present, null when none is entered, and page state
// (focus, the sample loaded, field errors, the result) never travels. The product count (2–6) is
// one of the page's field rules, so it is checked there with the others.
const text = z.string().max(20);

/** The products, F and T, then the page's own field rules. */
export const salesMixInputSchema = z
  .strictObject({
    products: z.array(z.strictObject({ price: text, variableCost: text, mix: text })),
    fixedCosts: text,
    targetProfit: text.nullable(),
  })
  .superRefine((input, context) => {
    for (const { path, code } of salesMixFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
