import { z } from "zod";
import { companySchema } from "./master-data.ts";

// FAMA-02b (D842): `/api/v1/demo/textbook`. A subpath export (D814): it stays out of the barrel
// and the first screen. The web app cannot import `@erp/core/textbook`, so GET serves the
// catalogue it shows; POST creates one new sandbox company with every sample posted.
export const textbookSampleSchema = z.strictObject({
  id: z.string().regex(/^[A-Z]{2,4}-\d{1,2}$/u),
  title: z.string().min(1).max(200),
  month: z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/u),
  steps: z.number().int().min(1).max(30),
  references: z
    .array(z.strictObject({ book: z.string().max(200), chapters: z.array(z.string().max(200)) }))
    .max(10),
});
export const textbookCatalogueSchema = z.strictObject({
  samples: z.array(textbookSampleSchema).max(20),
});
export const textbookGenerateSchema = z.strictObject({});
export const textbookGeneratedSchema = z.strictObject({
  company: companySchema,
  samples: z.array(textbookSampleSchema.shape.id).min(1).max(20),
});
export type TextbookSampleDto = z.infer<typeof textbookSampleSchema>;
export type TextbookCatalogueDto = z.infer<typeof textbookCatalogueSchema>;
export type TextbookGeneratedDto = z.infer<typeof textbookGeneratedSchema>;
