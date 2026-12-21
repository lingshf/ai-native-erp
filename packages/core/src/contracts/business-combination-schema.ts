import { z } from "zod";
import {
  businessCombinationFieldIssues,
  businessCombinationFields,
} from "./business-combination-fields.ts";

// FAMA-79 (D1315 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the six text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does (a combination type other than the two is a 400). With no
// whole-set rule, every accepted input calculates.
const shape = Object.fromEntries(businessCombinationFields.map((field) => [field, z.string()]));

/** The six inputs as text, then the page's own field rules. */
export const businessCombinationInputSchema = z
  .strictObject(shape as Record<(typeof businessCombinationFields)[number], z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of businessCombinationFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
