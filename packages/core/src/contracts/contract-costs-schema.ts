import { z } from "zod";
import {
  type ContractCostsField,
  contractCostsFieldIssues,
  contractCostsFields,
} from "./contract-costs-fields.ts";

// FAMA-96 (D1361): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the eight text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. The whole-set rule is not the schema's: it answers 200
// with `invalid`.
const shape = Object.fromEntries(contractCostsFields.map((field) => [field, z.string()]));

/** The eight inputs as text, then the page's own field rules. */
export const contractCostsInputSchema = z
  .strictObject(shape as Record<ContractCostsField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of contractCostsFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
