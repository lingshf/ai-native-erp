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
/** The panel's view; a candidate's `preview`/`previewCommand` are dropped first (see below). */
export const aiSettlementSuggestViewSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("candidate"),
    items: aiSettlementSuggestItemsSchema,
    explanation: aiSettlementSuggestExplanationSchema,
    previewOnly: z.tuple([z.literal("paymentId")]),
  }),
  aiSettlementSuggestInvalidSchema,
]);
export type AiSettlementSuggestViewDto = z.infer<typeof aiSettlementSuggestViewSchema>;

/**
 * What the panel parses a reply with. The panel never reads the preview, so a candidate's
 * `preview` and `previewCommand` are left out before the strict parse; this keeps the trade
 * schemas (and any zod builder no other screen uses) out of the lazy chunk.
 */
export const aiSettlementSuggestView = {
  safeParse: (value: unknown) => aiSettlementSuggestViewSchema.safeParse(withoutPreview(value)),
};

function withoutPreview(value: unknown) {
  if (typeof value !== "object" || value === null) return value;
  const { preview, previewCommand, ...view } = value as Record<string, unknown>;
  return view.status === "candidate" ? view : value;
}
