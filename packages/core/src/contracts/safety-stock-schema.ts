import { z } from "zod";
import {
  type SafetyStockField,
  safetyStockFieldIssues,
  safetyStockFields,
} from "./safety-stock-fields.ts";

// FAMA-93 (D1348 ②④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the thirteen text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. A field problem is a 400; the two whole-set rules are not
// the schema's: they answer 200 with `invalid` (as MA-42's).
const shape = Object.fromEntries(safetyStockFields.map((field) => [field, z.string()]));

/** The thirteen inputs as text, then the page's own field rules. */
export const safetyStockInputSchema = z
  .strictObject(shape as Record<SafetyStockField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of safetyStockFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
