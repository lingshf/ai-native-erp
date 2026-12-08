import { z } from "zod";
import { leaseLiabilityFieldIssues } from "./lease-liability.ts";

// FAMA-32 (D1047): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these five fields, each by `leaseLiabilityFieldIssues`. A `result` sent along fails as unknown. */
export const leaseLiabilityInputSchema = z
  .strictObject({
    payment: text,
    periods: text,
    ratePercent: text,
    timing: text,
    initialDirectCosts: text,
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of leaseLiabilityFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
