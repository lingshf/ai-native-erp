import { z } from "zod";
import {
  accountingPolicyChangeFieldIssues,
  accountingPolicyChangeFields,
} from "./accounting-policy-change-fields.ts";

// FAMA-69 (D1271 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the six text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. With no whole-set rule, every accepted input calculates.
const shape = Object.fromEntries(accountingPolicyChangeFields.map((field) => [field, z.string()]));

/** The six inputs as text, then the page's own field rules. */
export const accountingPolicyChangeInputSchema = z
  .strictObject(shape as Record<(typeof accountingPolicyChangeFields)[number], z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of accountingPolicyChangeFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
