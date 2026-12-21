import { z } from "zod";
import {
  type ProductPricingField,
  productPricingFieldIssues,
  productPricingFields,
} from "./product-pricing-fields.ts";

// FAMA-76 (D1310 ②③): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the nine text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. There is no whole-set rule: any field problem is a 400.
const shape = Object.fromEntries(productPricingFields.map((field) => [field, z.string()]));

/** The nine inputs as text, then the page's own field rules. */
export const productPricingInputSchema = z
  .strictObject(shape as Record<ProductPricingField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of productPricingFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
