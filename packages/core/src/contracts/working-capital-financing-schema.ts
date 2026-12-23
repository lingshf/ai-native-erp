import { z } from "zod";
import {
  type WorkingCapitalFinancingField,
  workingCapitalFinancingFieldIssues,
  workingCapitalFinancingFields,
} from "./working-capital-financing-fields.ts";

// FAMA-91 (D1341): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the six text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. A field problem is a 400; the two whole-set rules are not
// the schema's: they answer 200 with `invalid` (as MA-41's).
const shape = Object.fromEntries(workingCapitalFinancingFields.map((field) => [field, z.string()]));

/** The six inputs as text, then the page's own field rules. */
export const workingCapitalFinancingInputSchema = z
  .strictObject(shape as Record<WorkingCapitalFinancingField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of workingCapitalFinancingFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
