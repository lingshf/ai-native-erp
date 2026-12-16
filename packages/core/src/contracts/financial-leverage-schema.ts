import { z } from "zod";
import {
  type FinancialLeverageField,
  financialLeverageFieldIssues,
  financialLeverageFields,
} from "./financial-leverage-fields.ts";

// FAMA-65 (D1258 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the eight text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. The whole-set rule is not the schema's: a request that
// breaks it is answered 200 with `invalid`.
const shape = Object.fromEntries(financialLeverageFields.map((field) => [field, z.string()]));

/** The eight inputs as text, then the page's own field rules. */
export const financialLeverageInputSchema = z
  .strictObject(shape as Record<FinancialLeverageField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of financialLeverageFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
