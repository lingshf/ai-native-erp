import { z } from "zod";
import {
  type ProjectSensitivityField,
  projectSensitivityFieldIssues,
  projectSensitivityFields,
} from "./project-sensitivity-fields.ts";

// FAMA-87 (D1332 ⑥): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the eight text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. A field problem is a 400; the two whole-set rules are not
// the schema's: they answer 200 with `invalid` (as MA-39's).
const shape = Object.fromEntries(projectSensitivityFields.map((field) => [field, z.string()]));

/** The eight inputs as text, then the page's own field rules. */
export const projectSensitivityInputSchema = z
  .strictObject(shape as Record<ProjectSensitivityField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of projectSensitivityFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
