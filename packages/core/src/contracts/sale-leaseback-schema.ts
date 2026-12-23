import { z } from "zod";
import {
  type SaleLeasebackNumberField,
  saleLeasebackFieldIssues,
  saleLeasebackNumberFields,
  saleLeasebackTransfers,
} from "./sale-leaseback-fields.ts";

// FAMA-88 (D1336): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the seven keys, every value text and the transfer only "sale" or "notSale"; the
// page's own field rules then run on them, so the schema accepts exactly what the page does. The
// whole-set rules are not the schema's: they answer 200 with `invalid` (as FA-42's).
const numbers = Object.fromEntries(saleLeasebackNumberFields.map((field) => [field, z.string()]));

/** The choice and the six numbers as text, then the page's own field rules. */
export const saleLeasebackInputSchema = z
  .strictObject({
    transfer: z.enum(saleLeasebackTransfers),
    ...(numbers as Record<SaleLeasebackNumberField, z.ZodString>),
  })
  .superRefine((input, context) => {
    for (const { field, code } of saleLeasebackFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
