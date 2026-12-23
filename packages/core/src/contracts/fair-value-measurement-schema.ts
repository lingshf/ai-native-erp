import { z } from "zod";
import {
  type FairValueMeasurementField,
  fairValueMeasurementFieldIssues,
  fairValueMeasurementFields,
} from "./fair-value-measurement-fields.ts";

// FAMA-82 (D1321 ②③): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the seven text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does (a principal market other than the three is a 400). The
// whole-set rules are not the schema's: they answer 200 with `invalid` (as MA-37's).
const shape = Object.fromEntries(fairValueMeasurementFields.map((field) => [field, z.string()]));

/** The seven inputs as text, then the page's own field rules. */
export const fairValueMeasurementInputSchema = z
  .strictObject(shape as Record<FairValueMeasurementField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of fairValueMeasurementFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
