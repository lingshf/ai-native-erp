import { z } from "zod";
import { companyCodeSchema, periodSchema, revisionSchema } from "./master-data.ts";
import { journalLineSchema, journalReceiptSchema } from "./journals.ts";
const command = {
  company: companyCodeSchema,
  revision: revisionSchema,
  commandId: z.uuidv4(),
};
const month = periodSchema.shape.month;
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);
export const closePreviewRequestSchema = z.strictObject(command);
export const closeConfirmSchema = z.strictObject({
  ...command,
  fingerprint,
  confirmation: z.literal("CLOSE"),
});
export const openNextSchema = z.strictObject({
  company: companyCodeSchema,
  revision: revisionSchema,
});
export const closePreviewSchema = z.strictObject({
  ...command,
  month,
  fingerprint,
  action: z.enum(["freeze", "close"]),
  snapshot: z.strictObject({
    watermark: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    accountRevision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  }),
  date: z.iso.date(),
  netProfit: z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER),
  blockers: z.array(z.enum(["drafts", "queue", "priorPeriods"])).max(3),
  lines: z.array(journalLineSchema).max(10000),
});
export const closeResultSchema = z.strictObject({
  preview: closePreviewSchema,
  period: periodSchema,
  receipt: journalReceiptSchema,
});
export type ClosePreviewDto = z.infer<typeof closePreviewSchema>;
export type CloseResultDto = z.infer<typeof closeResultSchema>;

// AI-09 (D867): `GET /api/v1/periods/close-checklist`, the close preview's blockers with links.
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
