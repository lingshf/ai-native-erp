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
