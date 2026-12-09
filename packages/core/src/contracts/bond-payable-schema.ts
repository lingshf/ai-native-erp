import { z } from "zod";
import { bondPayableFieldIssues } from "./bond-payable.ts";

// FAMA-37 (D1077): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these seven fields, each by `bondPayableFieldIssues` (the conversion period's cap too). */
export const bondPayableInputSchema = z
  .strictObject({
    faceValue: text,
    couponRatePercent: text,
    periods: text,
    marketRatePercent: text,
    proceeds: text,
    conversionPeriod: text,
    shareCapital: text,
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of bondPayableFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
