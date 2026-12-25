import { z } from "zod";
import {
  type CapitalStructureField,
  capitalStructureFieldIssues,
  capitalStructureFields,
} from "./capital-structure-fields.ts";

// FAMA-99 (D1365): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the thirteen text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. A field problem is a 400; the whole-set rules are not the
// schema's: they answer 200 with `invalid` (as MA-45's).
const shape = Object.fromEntries(capitalStructureFields.map((field) => [field, z.string()]));

/** The thirteen inputs as text, then the page's own field rules. */
export const capitalStructureInputSchema = z
  .strictObject(shape as Record<CapitalStructureField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of capitalStructureFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
