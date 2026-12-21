import { z } from "zod";
import {
  type EnterpriseValuationField,
  enterpriseValuationFieldIssues,
  enterpriseValuationFields,
} from "./enterprise-valuation-fields.ts";

// FAMA-73 (D1299 ②③): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the six text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. The whole-set rule is not the schema's: a request that
// breaks it is answered 200 with `invalid`.
const shape = Object.fromEntries(enterpriseValuationFields.map((field) => [field, z.string()]));

/** The six inputs as text, then the page's own field rules. */
export const enterpriseValuationInputSchema = z
  .strictObject(shape as Record<EnterpriseValuationField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of enterpriseValuationFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
