import { z } from "zod";
import {
  aiSettlementSuggestExplanationSchema,
  aiSettlementSuggestInvalidSchema,
  aiSettlementSuggestItemsSchema,
} from "./ai-settlement-suggest-view.ts";
import { companyCodeSchema } from "./master-data.ts";
import { tradeSettlementCommandSchema, tradeSettlementPreviewSchema } from "./trade-documents.ts";

// AI-08 (D866): `POST /api/v1/ai/settlement-suggest`. A subpath export (D814); the web panel loads only the
// lean `./ai-settlement-suggest-view.ts`. The amount is a positive decimal in the settlement currency; the
// server checks its decimal places against that currency.
const amount = z
  .string()
  .max(24)
  .regex(/^(?:0|[1-9]\d{0,15})(?:\.\d{1,4})?$/u)
  .refine((value) => /[1-9]/u.test(value));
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
    items: aiSettlementSuggestItemsSchema,
    explanation: aiSettlementSuggestExplanationSchema,
    preview: tradeSettlementPreviewSchema,
    /** The command the preview ran; its `paymentId` is for the preview only. */
    previewCommand: tradeSettlementCommandSchema,
    previewOnly: z.tuple([z.literal("paymentId")]),
  }),
  aiSettlementSuggestInvalidSchema,
]);
export type AiSettlementSuggestRequestDto = z.infer<typeof aiSettlementSuggestRequestSchema>;
export type AiSettlementSuggestResultDto = z.infer<typeof aiSettlementSuggestResultSchema>;
