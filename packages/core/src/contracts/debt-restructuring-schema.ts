import { z } from "zod";
import { debtRestructuringFieldIssues } from "./debt-restructuring-fields.ts";

// FAMA-59 (D1225 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict union by
// `method`: `asset` has exactly six keys and `equity` exactly eight, all decimal text, so a key of
// the other method is rejected. The page's own field rules (the 20-character limit and the three
// cross-field rules included) then run on them, so the schema accepts exactly what the page does.
const text = z.string();
const claim = { balance: text, allowance: text, fairValue: text, fees: text };

/** The chosen method's inputs as text, then the page's own field rules. */
export const debtRestructuringInputSchema = z
  .discriminatedUnion("method", [
    z.strictObject({ method: z.literal("asset"), ...claim, inventoryCarrying: text }),
    z.strictObject({
      method: z.literal("equity"),
      ...claim,
      shares: text,
      parValue: text,
      sharePrice: text,
    }),
  ])
  .superRefine((input, context) => {
    for (const { field, code } of debtRestructuringFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
