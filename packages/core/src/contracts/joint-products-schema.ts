import { z } from "zod";
import { jointProductsFieldIssues, MAX_PRODUCTS, MIN_PRODUCTS } from "./joint-products.ts";

// FAMA-44 (D1130 ⑤): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. There is no name
// field: a product's name stays on the page.
const text = z.string().max(20);
const further = z.strictObject({ cost: text, finalPrice: text });
const product = z.strictObject({ quantity: text, splitPrice: text, further: further.nullable() });
/** Two or three products, then the field rules. */
export const jointProductsInputSchema = z
  .strictObject({
    jointCost: text,
    products: z.array(product).min(MIN_PRODUCTS).max(MAX_PRODUCTS),
  })
  .superRefine((input, context) => {
    for (const { path, code } of jointProductsFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
