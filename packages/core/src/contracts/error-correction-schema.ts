import { z } from "zod";
import { errorCorrectionFieldIssues, errorCorrectionFields } from "./error-correction-fields.ts";

// FAMA-67 (D1263 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the five text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. With no whole-set rule, every accepted input calculates.
const shape = Object.fromEntries(errorCorrectionFields.map((field) => [field, z.string()]));

/** The five inputs as text, then the page's own field rules. */
export const errorCorrectionInputSchema = z
  .strictObject(shape as Record<(typeof errorCorrectionFields)[number], z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of errorCorrectionFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
