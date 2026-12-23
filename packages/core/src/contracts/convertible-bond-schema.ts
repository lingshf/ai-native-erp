import { z } from "zod";
import {
  type ConvertibleBondField,
  convertibleBondFieldIssues,
  convertibleBondFields,
} from "./convertible-bond-fields.ts";

// FAMA-85 (D1327 ⑥): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the twelve text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. A field problem is a 400; the four whole-set rules are not
// the schema's: they answer 200 with `invalid` (as MA-37's).
const shape = Object.fromEntries(convertibleBondFields.map((field) => [field, z.string()]));

/** The twelve inputs as text, then the page's own field rules. */
export const convertibleBondInputSchema = z
  .strictObject(shape as Record<ConvertibleBondField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of convertibleBondFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
