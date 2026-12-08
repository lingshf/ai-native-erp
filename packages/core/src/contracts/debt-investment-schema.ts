import { z } from "zod";
import { debtInvestmentFieldIssues } from "./debt-investment.ts";

// FAMA-33 (D1055): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these five fields, each by `debtInvestmentFieldIssues`. A `result` sent along fails as unknown. */
export const debtInvestmentInputSchema = z
  .strictObject({
    faceValue: text,
    couponRatePercent: text,
    periods: text,
    price: text,
    transactionCosts: text,
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of debtInvestmentFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
