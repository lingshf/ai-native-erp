import { z } from "zod";
import { companyCodeSchema, periodSchema } from "./master-data.ts";
import { closePreviewSchema } from "./period-close.ts";

// AI-09 (D867): `GET /api/v1/periods/close-checklist`, the close preview's blockers with links. A
// subpath of its own so the period close route does not carry it; only the lazy checklist does.
const month = periodSchema.shape.month;
export const closeChecklistQuerySchema = z.strictObject({ company: companyCodeSchema, month });
export const closeChecklistItemSchema = z.strictObject({
  key: closePreviewSchema.shape.blockers.element,
  count: z.number().int().positive(),
  earliestPrior: month.optional(),
  href: z.string().max(300),
});
export const closeChecklistSchema = z.strictObject({
  company: companyCodeSchema,
  month,
  status: periodSchema.shape.status,
  items: z.array(closeChecklistItemSchema).max(3),
});
export type CloseChecklistDto = z.infer<typeof closeChecklistSchema>;
export type CloseChecklistItemDto = z.infer<typeof closeChecklistItemSchema>;
