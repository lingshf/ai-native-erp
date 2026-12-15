import { z } from "zod";
import { creditPolicyFieldIssues } from "./credit-policy-fields.ts";

// FAMA-60 (D1232 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. Exactly four top
// keys, each plan exactly six, all decimal text (14 leaves); the page's own field rules (the
// 20-character limit and share_without_discount included) then run on them, so the schema
// accepts exactly what the page does.
const text = z.string();
const plan = z.strictObject({
  sales: text,
  collectionDays: text,
  badDebtRate: text,
  discountRate: text,
  discountShare: text,
  collectionCost: text,
});

/** The shared rates and both plans as text, then the page's own field rules. */
export const creditPolicyInputSchema = z
  .strictObject({
    variableCostRate: text,
    capitalCostRate: text,
    current: plan,
    proposed: plan,
  })
  .superRefine((input, context) => {
    for (const { path, code } of creditPolicyFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [...path], message: code });
    }
  });
