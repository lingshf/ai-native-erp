import { z } from "zod";
import { openItemQuerySchema } from "./trade-documents.ts";

/**
 * FX-08b (design decision 10): the open-item query with the server-side document-currency filter.
 * Kept out of trade-documents.ts because the browser bundles that module and never parses this
 * query (D829: other routes stay ±0).
 */
export const openItemFilterSchema = openItemQuerySchema.extend({
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/u)
    .optional(),
});
