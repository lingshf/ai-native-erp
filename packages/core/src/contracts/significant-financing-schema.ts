import { z } from "zod";
import {
  type SignificantFinancingNumberField,
  significantFinancingFieldIssues,
  significantFinancingNumberFields,
  significantFinancingTimings,
} from "./significant-financing-fields.ts";

// FAMA-98 (D1364): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the four keys, every value text and the timing only "deferred" or "advance" (as
// FA-43's transfer); the page's own field rules then run on them, so the schema accepts exactly
// what the page does. There is no whole-set rule, so nothing answers 200 with `invalid`.
const numbers = Object.fromEntries(
  significantFinancingNumberFields.map((field) => [field, z.string()]),
);

/** The choice and the three numbers as text, then the page's own field rules. */
export const significantFinancingInputSchema = z
  .strictObject({
    timing: z.enum(significantFinancingTimings),
    ...(numbers as Record<SignificantFinancingNumberField, z.ZodString>),
  })
  .superRefine((input, context) => {
    for (const { field, code } of significantFinancingFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
