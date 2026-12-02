import type { FastifyInstance } from "fastify";
import type { AiIntentService } from "@erp/core/application";
import { aiIntentResultSchema } from "@erp/core/contracts/ai-intent";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { registerAiPost } from "./ai-assistant.ts";

/** AI-02 (D851): `POST /api/v1/ai/intent`, read-only; 503 when AI is off. */
export function registerAiIntentRoute(
  server: FastifyInstance,
  service: AiIntentService | undefined,
  boundary: LocalFinanceBoundary,
) {
  registerAiPost(
    server,
    boundary,
    "intent",
    service &&
      (async (input, signal) => aiIntentResultSchema.parse(await service.intent(input, signal))),
  );
}
