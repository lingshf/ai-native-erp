import type { FastifyInstance } from "fastify";
import type { AiAssistantService, AiBudgetDraftService } from "@erp/core/application";
import {
  aiBudgetDraftRequestSchema,
  aiBudgetDraftResultSchema,
  type AiBudgetDraftRequestDto,
} from "@erp/core/contracts/budgets";
import {
  aiRequestSchema,
  aiDraftResultSchema,
  aiExplainResultSchema,
  aiStatusSchema,
  type AiStatusDto,
} from "@erp/core/contracts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError } from "./errors.ts";
type AiInput = Parameters<AiAssistantService["draft"]>[0];
type BodySchema<I> = {
  safeParse(body: unknown): { success: true; data: I } | { success: false };
};
/**
 * One AI POST endpoint: JSON body, no query, 503 without a service, cancelled when the client
 * leaves. The body is `aiRequestSchema` unless the endpoint has its own `schema` (AI-04, D852).
 */
export function registerAiPost<I = AiInput>(
  server: FastifyInstance,
  boundary: LocalFinanceBoundary,
  action: string,
  run: ((input: I, signal: AbortSignal) => Promise<unknown>) | undefined,
  schema: BodySchema<I> = aiRequestSchema as unknown as BodySchema<I>,
) {
  server.all(`/api/v1/ai/${action}`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    if (request.headers["content-type"]?.split(";")[0]?.trim() !== "application/json")
      throw httpError(415);
    if (Object.keys(request.query ?? {}).length) throw httpError(400);
    const input = schema.safeParse(request.body);
    if (!input.success) throw httpError(400);
    if (!run) throw httpError(503);
    const controller = new AbortController();
    const cancel = () => {
      if (!reply.raw.writableEnded) controller.abort();
    };
    reply.raw.once("close", cancel);
    try {
      return await run(input.data, controller.signal);
    } finally {
      reply.raw.removeListener("close", cancel);
    }
  });
}
export function registerAiRoutes(
  server: FastifyInstance,
  service: AiAssistantService | undefined,
  boundary: LocalFinanceBoundary,
  provider: AiStatusDto["provider"] = service ? "copilot" : "off",
  intent = false,
  interpret = false,
  budgetDraft?: AiBudgetDraftService,
  match = false,
) {
  const on = !!service && provider !== "off";
  const status = aiStatusSchema.parse(
    on
      ? {
          provider,
          modes: [
            "draft",
            "explain",
            ...(intent ? ["intent"] : []),
            ...(interpret ? ["interpret"] : []),
            ...(budgetDraft ? ["budget-draft"] : []),
            ...(match ? ["match"] : []),
          ],
        }
      : { provider: "off", modes: [] },
  );
  server.all("/api/v1/ai/status", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    if (Object.keys(request.query ?? {}).length) throw httpError(400);
    return status;
  });
  registerAiPost(
    server,
    boundary,
    "draft",
    service &&
      (async (input, signal) => aiDraftResultSchema.parse(await service.draft(input, signal))),
  );
  registerAiPost(
    server,
    boundary,
    "explain",
    service &&
      (async (input, signal) => aiExplainResultSchema.parse(await service.explain(input, signal))),
  );
  // FAMA-08 (D861): served exactly when `/ai/status` lists `budget-draft`; otherwise 503.
  const draft = on ? budgetDraft : undefined;
  registerAiPost<AiBudgetDraftRequestDto>(
    server,
    boundary,
    "budget-draft",
    draft &&
      (async (input, signal) =>
        aiBudgetDraftResultSchema.parse(await draft.budgetDraft(input, signal))),
    aiBudgetDraftRequestSchema,
  );
}
