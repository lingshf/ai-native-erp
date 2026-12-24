import { z } from "zod";
import {
  type UnequalLifeProjectsField,
  unequalLifeProjectsFieldIssues,
  unequalLifeProjectsFields,
} from "./unequal-life-projects-fields.ts";

// FAMA-97 (D1362): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the seven text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. A field problem is a 400; the whole-set rule is not the
// schema's: it answers 200 with `invalid` (as MA-44's).
const shape = Object.fromEntries(unequalLifeProjectsFields.map((field) => [field, z.string()]));

/** The seven inputs as text, then the page's own field rules. */
export const unequalLifeProjectsInputSchema = z
  .strictObject(shape as Record<UnequalLifeProjectsField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of unequalLifeProjectsFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
