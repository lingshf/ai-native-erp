import { z } from "zod";
import {
  type DefinedBenefitPlanField,
  definedBenefitPlanFieldIssues,
  definedBenefitPlanFields,
} from "./defined-benefit-plan-fields.ts";

// FAMA-84 (D1326 ②③): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the eight text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. The whole-set rules are not the schema's: they answer 200
// with `invalid` (as FA-40's).
const shape = Object.fromEntries(definedBenefitPlanFields.map((field) => [field, z.string()]));

/** The eight inputs as text, then the page's own field rules. */
export const definedBenefitPlanInputSchema = z
  .strictObject(shape as Record<DefinedBenefitPlanField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of definedBenefitPlanFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
