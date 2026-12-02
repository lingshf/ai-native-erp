import type { FastifyInstance, FastifyRequest } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import {
  budgetActualSchema,
  budgetRequestSchema,
  budgetSaveRequestSchema,
  budgetViewSchema,
} from "@erp/core/contracts/management-accounting";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError } from "./errors.ts";

function monthQuery(request: FastifyRequest) {
  const parsed = budgetRequestSchema.safeParse(request.query);
  if (!parsed.success) throw httpError(400);
  return parsed.data;
}

/**
 * FAMA-08 (D846, D861): `GET|PUT /api/v1/ma/budgets` reads and replaces one month's budget under its
 * revision; `GET /api/v1/ma/budget-actual` is read-only. Rule failures come back as field errors.
 */
export function registerBudgetRoutes(
  server: FastifyInstance,
  service: ApplicationServices["budgets"] | undefined,
  boundary: LocalFinanceBoundary,
) {
  server.all("/api/v1/ma/budgets", async (request, reply) => {
    boundary.assert(request, reply, ["GET", "PUT"]);
    if (request.method === "GET") {
      const query = monthQuery(request);
      if (!service) throw httpError(503);
      return budgetViewSchema.parse(await service.budget(query));
    }
    if (request.headers["content-type"]?.split(";")[0]?.trim() !== "application/json")
      throw httpError(415);
    if (Object.keys(request.query ?? {}).length) throw httpError(400);
    const parsed = budgetSaveRequestSchema.safeParse(request.body);
    if (!parsed.success) throw httpError(400);
    if (!service) throw httpError(503);
    return budgetViewSchema.parse(await service.saveBudget(parsed.data));
  });
  server.all("/api/v1/ma/budget-actual", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const query = monthQuery(request);
    if (!service) throw httpError(503);
    return budgetActualSchema.parse(await service.budgetActual(query));
  });
}
