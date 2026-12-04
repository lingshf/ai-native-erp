import type { FastifyInstance } from "fastify";
import type { AiInterpretService } from "@erp/core/application";
import { aiInterpretResultSchema } from "@erp/core/contracts/ai-interpret";
import {
  aiInterpretServerRequestSchema,
  type AiInterpretServerRequestDto,
} from "@erp/core/contracts/ai-interpret-request";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { registerAiPost } from "./ai-assistant.ts";

/** AI-04 (D836, D852): `POST /api/v1/ai/interpret`, read-only; 503 when AI is off. */
export function registerAiInterpretRoute(
  server: FastifyInstance,
  service: AiInterpretService | undefined,
  boundary: LocalFinanceBoundary,
) {
  registerAiPost<AiInterpretServerRequestDto>(
    server,
    boundary,
    "interpret",
    service &&
      (async (input, signal) =>
        aiInterpretResultSchema.parse(await service.interpret(input, signal))),
    aiInterpretServerRequestSchema,
  );
}
