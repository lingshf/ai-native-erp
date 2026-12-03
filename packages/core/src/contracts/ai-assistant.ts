import { z } from "zod";
import { companyCodeSchema, periodSchema } from "./master-data.ts";
import { journalDraftSchema } from "./journals.ts";
export const aiRequestSchema = z.strictObject({
  company: companyCodeSchema,
  month: periodSchema.shape.month,
  prompt: z.string().trim().min(1).max(4000),
});
export const aiDraftResultSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("candidate"),
    draft: journalDraftSchema,
    rationale: z.string().min(1).max(2000),
  }),
  z.strictObject({
    status: z.literal("invalid"),
    draft: journalDraftSchema.nullable(),
    rationale: z.string().max(2000).nullable(),
    issues: z
      .array(z.strictObject({ path: z.string().max(200), messageKey: z.string().max(200) }))
      .min(1)
      .max(100),
  }),
]);
export const aiExplainResultSchema = z.strictObject({ text: z.string().min(1).max(262144) });
export type AiDraftResultDto = z.infer<typeof aiDraftResultSchema>;
export const aiStatusSchema = z.strictObject({
  provider: z.enum(["off", "copilot", "demo"]),
  modes: z
    .array(z.enum(["draft", "explain", "intent", "interpret", "budget-draft", "match"]))
    .max(6),
});
export type AiStatusDto = z.infer<typeof aiStatusSchema>;
/** D849: the only prompts the demo adapter scripts; shared by the adapter and the panel. */
export const aiDemoExamples = {
  zh: ["用现金支付本月房租 3,000 元", "服务收入 5,000 元"],
  en: ["Rent 3,000 in cash", "Services 5,000"],
} as const;
