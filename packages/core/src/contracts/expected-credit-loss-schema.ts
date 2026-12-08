import { z } from "zod";
import { expectedCreditLossFieldIssues } from "./expected-credit-loss.ts";

// FAMA-36 (D1070): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these six fields, each by `expectedCreditLossFieldIssues` (the carrying-amount cap too). */
export const expectedCreditLossInputSchema = z
  .strictObject({
    faceValue: text,
    couponRatePercent: text,
    periods: text,
    price: text,
    transactionCosts: text,
    assessments: z.array(z.strictObject({ stage: text, expectedLoss: text })).max(59),
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of expectedCreditLossFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
