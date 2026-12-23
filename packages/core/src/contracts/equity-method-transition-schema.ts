import { z } from "zod";
import {
  type EquityMethodTransitionField,
  equityMethodTransitionFieldIssues,
  equityMethodTransitionFields,
} from "./equity-method-transition-fields.ts";

// FAMA-86 (D1331 ②③): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the ten text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. The whole-set rules are not the schema's: they answer 200
// with `invalid` (as FA-41's).
const shape = Object.fromEntries(equityMethodTransitionFields.map((field) => [field, z.string()]));

/** The ten inputs as text, then the page's own field rules. */
export const equityMethodTransitionInputSchema = z
  .strictObject(shape as Record<EquityMethodTransitionField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of equityMethodTransitionFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
