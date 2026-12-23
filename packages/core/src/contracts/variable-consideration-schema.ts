import { z } from "zod";
import {
  type VariableConsiderationField,
  variableConsiderationFieldIssues,
  variableConsiderationFields,
} from "./variable-consideration-fields.ts";

// FAMA-90 (D1340): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the nine text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does (the method is trimmed, so " mostLikely " passes, as FA-40's
// principal market). The whole-set rules are not the schema's: they answer 200 with `invalid`.
const shape = Object.fromEntries(variableConsiderationFields.map((field) => [field, z.string()]));

/** The nine inputs as text, then the page's own field rules. */
export const variableConsiderationInputSchema = z
  .strictObject(shape as Record<VariableConsiderationField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of variableConsiderationFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
