import { z } from "zod";
import { companyCodeSchema, periodSchema } from "./master-data.ts";

// AI-05 (D839): `GET /api/v1/insights`, the home page's "needs attention" list. Deterministic, no
// AI. A subpath export (D814): it stays out of the barrel; only the lazy home card imports it.
const decimal = z
  .string()
  .max(40)
  .regex(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/u);
const month = periodSchema.shape.month;

export const insightCategories = [
  "overdueReceivables",
  "overduePayables",
  "journalDrafts",
  "eventQueue",
  "closeBlockers",
  "zeroCostStock",
  "fxExposure",
] as const;
export const insightCategorySchema = z.enum(insightCategories);
export const insightsQuerySchema = z.strictObject({
  company: companyCodeSchema,
  month: month.optional(),
});
export const insightTopSchema = z.strictObject({
  documentId: z.string().max(80),
  number: z.string().max(80),
  party: z.string().max(80),
  dueDate: z.string().length(10),
  amount: decimal,
  href: z.string().max(300),
});
export const insightSchema = z.strictObject({
  id: z.string().max(60),
  category: insightCategorySchema,
  count: z.number().int().positive(),
  amount: decimal.optional(),
  currency: z.string().length(3).optional(),
  href: z.string().max(300),
  top: z.array(insightTopSchema).max(5).optional(),
});
export const insightsSchema = z.strictObject({
  company: companyCodeSchema,
  /** Null when the company has no period yet. */
  month: month.nullable(),
  items: z.array(insightSchema).max(2000),
});
export type InsightCategory = z.infer<typeof insightCategorySchema>;
export type InsightDto = z.infer<typeof insightSchema>;
export type InsightsDto = z.infer<typeof insightsSchema>;
