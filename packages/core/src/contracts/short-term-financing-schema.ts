import { z } from "zod";
import {
  type ShortTermFinancingField,
  shortTermFinancingFieldIssues,
  shortTermFinancingFields,
} from "./short-term-financing-fields.ts";

// FAMA-81 (D1319 ②③): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the five text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. A field problem is a 400; the whole-set rule is not the
// schema's: it answers 200 with `invalid` (as MA-36's).
const shape = Object.fromEntries(shortTermFinancingFields.map((field) => [field, z.string()]));

/** The five inputs as text, then the page's own field rules. */
export const shortTermFinancingInputSchema = z
  .strictObject(shape as Record<ShortTermFinancingField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of shortTermFinancingFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
