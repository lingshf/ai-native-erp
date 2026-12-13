import { z } from "zod";

export const healthSchema = z.strictObject({
  service: z.literal("ai-native-erp"),
  contractVersion: z.literal("1"),
  profile: z.literal("local"),
  data: z.enum(["unconfigured", "configured"]),
});

export const errorCodeSchema = z.enum([
  "INVALID_REQUEST",
  "FORBIDDEN",
  "NOT_FOUND",
  "METHOD_NOT_ALLOWED",
  "CONFLICT",
  "UNSUPPORTED_MEDIA_TYPE",
  "UNAVAILABLE",
  "INTERNAL_ERROR",
  "AI_UNAVAILABLE",
  "AI_TIMEOUT",
  "AI_CANCELLED",
  "AI_BUSY",
  "AI_RESPONSE",
  "AI_CLEANUP",
  "PAYLOAD_TOO_LARGE",
  "UNPROCESSABLE",
]);

export const errorSchema = z.strictObject({
  code: errorCodeSchema,
  messageKey: z.string().min(1),
  params: z.record(z.string(), z.union([z.string(), z.number().finite(), z.boolean()])),
  fieldErrors: z.array(z.strictObject({ path: z.string(), messageKey: z.string().min(1) })),
  requestId: z.uuid(),
  retryable: z.boolean(),
});

export type HealthResponse = z.infer<typeof healthSchema>;
export type ErrorResponse = z.infer<typeof errorSchema>;
