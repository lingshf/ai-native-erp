import { z } from "zod";
import {
  type CustomerLoyaltyPointsField,
  customerLoyaltyPointsFieldIssues,
  customerLoyaltyPointsFields,
} from "./customer-loyalty-points-fields.ts";

// FAMA-92 (D1347): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the eight text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. The whole-set rules are not the schema's: they answer 200
// with `invalid`.
const shape = Object.fromEntries(customerLoyaltyPointsFields.map((field) => [field, z.string()]));

/** The eight inputs as text, then the page's own field rules. */
export const customerLoyaltyPointsInputSchema = z
  .strictObject(shape as Record<CustomerLoyaltyPointsField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of customerLoyaltyPointsFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
