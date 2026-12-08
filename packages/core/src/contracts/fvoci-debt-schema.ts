import { z } from "zod";
import { fvociDebtFieldIssues } from "./fvoci-debt.ts";

// FAMA-34 (D1059): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these eight fields, each by `fvociDebtFieldIssues`. A `result` sent along fails as unknown. */
export const fvociDebtInputSchema = z
  .strictObject({
    faceValue: text,
    couponRatePercent: text,
    periods: text,
    price: text,
    transactionCosts: text,
    disposalPeriod: text,
    fairValues: z.array(text).max(59),
    disposalPrice: text,
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of fvociDebtFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
