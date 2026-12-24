import { z } from "zod";
import {
  type GradualSupplyField,
  gradualSupplyFieldIssues,
  gradualSupplyFields,
} from "./gradual-supply-fields.ts";

// FAMA-95 (D1353): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the eight text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. A field problem is a 400; the whole-set rule is not the
// schema's: it answers 200 with `invalid` (as MA-43's).
const shape = Object.fromEntries(gradualSupplyFields.map((field) => [field, z.string()]));

/** The eight inputs as text, then the page's own field rules. */
export const gradualSupplyInputSchema = z
  .strictObject(shape as Record<GradualSupplyField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of gradualSupplyFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
