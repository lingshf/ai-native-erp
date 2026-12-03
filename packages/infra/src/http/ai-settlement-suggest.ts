import type { FastifyInstance } from "fastify";
import type { AiSettlementSuggestService } from "@erp/core/application";
import {
  aiSettlementSuggestRequestSchema,
  aiSettlementSuggestResultSchema,
  type AiSettlementSuggestRequestDto,
} from "@erp/core/contracts/ai-settlement-suggest";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { registerAiPost } from "./ai-assistant.ts";

/** AI-08 (D866): `POST /api/v1/ai/settlement-suggest`, read-only; 503 when `match` is off. */
export function registerAiSettlementSuggestRoute(
  server: FastifyInstance,
  service: AiSettlementSuggestService | undefined,
  boundary: LocalFinanceBoundary,
) {
  registerAiPost<AiSettlementSuggestRequestDto>(
    server,
    boundary,
    "settlement-suggest",
    service &&
      (async (input, signal) =>
        aiSettlementSuggestResultSchema.parse(await service.suggest(input, signal))),
    aiSettlementSuggestRequestSchema,
  );
}
