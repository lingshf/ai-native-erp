import { z } from "zod";
import {
  type BondValuationField,
  bondValuationFieldIssues,
  bondValuationFields,
} from "./bond-valuation-fields.ts";

// FAMA-71 (D1285 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the five text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. There is no whole-set rule.
const shape = Object.fromEntries(bondValuationFields.map((field) => [field, z.string()]));

/** The five inputs as text, then the page's own field rules. */
export const bondValuationInputSchema = z
  .strictObject(shape as Record<BondValuationField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of bondValuationFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
