import { z } from "zod";
import {
  type SalesWithRightOfReturnField,
  salesWithRightOfReturnFieldIssues,
  salesWithRightOfReturnFields,
} from "./sales-with-right-of-return-fields.ts";

// FAMA-94 (D1352): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the six text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. The whole-set rule is not the schema's: it answers 200
// with `invalid`.
const shape = Object.fromEntries(salesWithRightOfReturnFields.map((field) => [field, z.string()]));

/** The six inputs as text, then the page's own field rules. */
export const salesWithRightOfReturnInputSchema = z
  .strictObject(shape as Record<SalesWithRightOfReturnField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of salesWithRightOfReturnFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
