import type { FastifyInstance } from "fastify";
import { type ApplicationServices, DomainError } from "@erp/core/application";
import {
  closePreviewRequestSchema,
  closeConfirmSchema,
  openNextSchema,
  closePreviewSchema,
  closeResultSchema,
  openedPeriodSchema,
  periodSchema,
} from "@erp/core/contracts";
import {
  closeChecklistQuerySchema,
  closeChecklistSchema,
} from "@erp/core/contracts/close-checklist";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError, withErrorParams } from "./errors.ts";

/** FG32-B §7 D1209 ①: a close refused for pending accruals answers 409 `accrual_pending`. */
async function namingPendingAccruals<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    const issue = error instanceof DomainError ? error.issue : undefined;
    if (issue && "scope" in issue && issue.scope === "business" && issue.path === "accrual")
      throw withErrorParams(error, { reason: "accrual_pending" });
    throw error;
  }
}

export function registerPeriodCloseRoutes(
  server: FastifyInstance,
  service: ApplicationServices["closing"] | undefined,
  boundary: LocalFinanceBoundary,
) {
  for (const action of ["close-preview", "close", "open-next"] as const) {
    server.all<{ Params: { id: string } }>(
      `/api/v1/periods/:id/${action}`,
      async (request, reply) => {
        boundary.assert(request, reply, ["POST"]);
        if (request.headers["content-type"]?.split(";")[0]?.trim() !== "application/json")
          throw httpError(415);
        if (Object.keys(request.query ?? {}).length) throw httpError(400);
        if (!service) throw httpError(503);
        const month = periodSchema.shape.month.safeParse(request.params.id);
        if (!month.success) throw httpError(400);
        if (action === "close-preview") {
          const parsed = closePreviewRequestSchema.safeParse(request.body);
          if (!parsed.success) throw httpError(400);
          return closePreviewSchema.parse(
            await service.preview({ ...parsed.data, month: month.data }),
          );
        }
        if (action === "close") {
          const parsed = closeConfirmSchema.safeParse(request.body);
          if (!parsed.success) throw httpError(400);
          const result = await namingPendingAccruals(() =>
            service.confirm({ ...parsed.data, month: month.data }),
          );
          return closeResultSchema.parse(result);
        }
        const parsed = openNextSchema.safeParse(request.body);
        if (!parsed.success) throw httpError(400);
        return openedPeriodSchema.parse(
          await service.openNext(parsed.data.company, month.data, parsed.data.revision),
        );
      },
    );
  }
  // AI-09 (D867): `GET /api/v1/periods/close-checklist?company&month` — fixed rules, never AI.
  server.all("/api/v1/periods/close-checklist", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    if (!service) throw httpError(503);
    const parsed = closeChecklistQuerySchema.safeParse(request.query);
    if (!parsed.success) throw httpError(400);
    return closeChecklistSchema.parse(await service.checklist(parsed.data));
  });
}
