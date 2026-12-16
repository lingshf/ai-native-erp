import { z } from "zod";
import {
  fxStatementTranslationFieldIssues,
  fxStatementTranslationFields,
} from "./fx-statement-translation-fields.ts";

// FAMA-63 (D1251 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the nine text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does.
const shape = Object.fromEntries(fxStatementTranslationFields.map((field) => [field, z.string()]));

/** The nine inputs as text, then the page's own field rules. */
export const fxStatementTranslationInputSchema = z
  .strictObject(shape as Record<(typeof fxStatementTranslationFields)[number], z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of fxStatementTranslationFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
