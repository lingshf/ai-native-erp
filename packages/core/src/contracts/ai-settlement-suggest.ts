import { z } from "zod";
import { companyCodeSchema } from "./master-data.ts";
import { tradeSettlementCommandSchema, tradeSettlementPreviewSchema } from "./trade-documents.ts";

// AI-08 (D866): `POST /api/v1/ai/settlement-suggest`. A subpath export (D814) so only the lazy
// suggestion chunk loads it. The amount is a positive decimal in the settlement currency; the
// server checks its decimal places against that currency.
const amount = z
  .string()
  .max(24)
  .regex(/^(?:0|[1-9]\d{0,15})(?:\.\d{1,4})?$/u)
  .refine((value) => /[1-9]/u.test(value));
const minor = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
export const aiSettlementSuggestRequestSchema = z.strictObject({
  company: companyCodeSchema,
  side: z.enum(["AP", "AR"]),
  party: companyCodeSchema,
  currency: z.string().regex(/^[A-Z]{3}$/u),
  date: z.iso.date(),
  amount,
  prompt: z.string().trim().max(500).optional(),
  language: z.enum(["zh", "en"]),
});
export const aiSettlementSuggestResultSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("candidate"),
    items: z
      .array(
        z.strictObject({
          itemId: z.uuidv4(),
          externalNo: z.string().max(100),
          dueDate: z.iso.date(),
          revision: minor,
          gross: minor,
        }),
      )
      .min(1)
      .max(50),
    explanation: z.string().min(1).max(2000),
    preview: tradeSettlementPreviewSchema,
    /** The command the preview ran; its `paymentId` is for the preview only. */
    previewCommand: tradeSettlementCommandSchema,
    previewOnly: z.tuple([z.literal("paymentId")]),
  }),
  z.strictObject({
    status: z.literal("invalid"),
    issues: z
      .array(
        z.strictObject({
          path: z.array(z.union([z.string().max(60), z.number().int().min(0)])).max(8),
          code: z.string().max(100),
        }),
      )
      .min(1)
      .max(20),
  }),
]);
export type AiSettlementSuggestRequestDto = z.infer<typeof aiSettlementSuggestRequestSchema>;
export type AiSettlementSuggestResultDto = z.infer<typeof aiSettlementSuggestResultSchema>;
