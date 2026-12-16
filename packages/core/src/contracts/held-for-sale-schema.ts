import { z } from "zod";
import { heldForSaleFieldIssues, heldForSaleFields } from "./held-for-sale-fields.ts";

// FAMA-64 (D1256 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the seven text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. The whole-set rules are not the schema's: a request that
// breaks them is answered 200 with `invalid`.
const shape = Object.fromEntries(heldForSaleFields.map((field) => [field, z.string()]));

/** The seven inputs as text, then the page's own field rules. */
export const heldForSaleInputSchema = z
  .strictObject(shape as Record<(typeof heldForSaleFields)[number], z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of heldForSaleFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
