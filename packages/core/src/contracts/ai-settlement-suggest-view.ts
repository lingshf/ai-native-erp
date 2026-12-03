import { z } from "zod";

// AI-08 (D866): what the "✦ AI settlement suggestion" panel reads from
// `POST /api/v1/ai/settlement-suggest`. A subpath of its own without the trade preview schemas, so
// the lazy chunk stays small; the full reply (`./ai-settlement-suggest.ts`) is built from it.
const minor = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
export const aiSettlementSuggestItemSchema = z.strictObject({
  itemId: z.uuidv4(),
  externalNo: z.string().max(100),
  dueDate: z.iso.date(),
  revision: minor,
  gross: minor,
});
export const aiSettlementSuggestItemsSchema = z.array(aiSettlementSuggestItemSchema).min(1).max(50);
export const aiSettlementSuggestExplanationSchema = z.string().min(1).max(2000);
export const aiSettlementSuggestInvalidSchema = z.strictObject({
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
});
/** The panel's view: a candidate keeps only its items and explanation; the preview is dropped. */
export const aiSettlementSuggestViewSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("candidate"),
    items: aiSettlementSuggestItemsSchema,
    explanation: aiSettlementSuggestExplanationSchema,
  }),
  aiSettlementSuggestInvalidSchema,
]);
export type AiSettlementSuggestViewDto = z.infer<typeof aiSettlementSuggestViewSchema>;
