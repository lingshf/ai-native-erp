import type { FastifyInstance, FastifyRequest } from "fastify";
import {
  calculateCvp,
  type AiBudgetDraftService,
  type ApplicationServices,
} from "@erp/core/application";
import {
  cvpActualsRequestSchema,
  cvpActualsResultSchema,
  cvpInputsSchema,
  cvpResultSchema,
} from "@erp/core/contracts/management-accounting";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError } from "./errors.ts";
import { registerBudgetRoutes } from "./ma-budgets.ts";
import { registerVarianceRoutes } from "./ma-variance.ts";

/** The management accounting part of `CreateApiOptions`. */
export interface MaApiOptions {
  readonly managementAccounting?: ApplicationServices["managementAccounting"];
  /** FAMA-08: budgets and budget vs actual (D861). */
  readonly budgets?: ApplicationServices["budgets"];
  /** FAMA-08: `POST /api/v1/ai/budget-draft`; composed on the assistant's adapter (D861). */
  readonly aiBudgetDraft?: AiBudgetDraftService;
  /** FAMA-07: standard cost variances and their journal candidate (D863). */
  readonly variance?: ApplicationServices["variance"];
}

export function jsonOnly(request: FastifyRequest) {
  if (request.headers["content-type"]?.split(";")[0]?.trim() !== "application/json")
    throw httpError(415);
  if (Object.keys(request.query ?? {}).length) throw httpError(400);
}

/**
 * FAMA-03 (D857): `POST /api/v1/ma/cvp` is a pure calculation (no company, never 503);
 * `POST /api/v1/ma/cvp/actuals` reads one product's month from the books. Both are read-only.
 * FAMA-08 adds the budget routes (ma-budgets.ts).
 */
export function registerManagementAccountingRoutes(
  server: FastifyInstance,
  options: MaApiOptions,
  boundary: LocalFinanceBoundary,
) {
  const service = options.managementAccounting;
  registerBudgetRoutes(server, options.budgets, boundary);
  registerVarianceRoutes(server, options.variance, boundary);
  server.all("/api/v1/ma/cvp", async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    jsonOnly(request);
    const parsed = cvpInputsSchema.safeParse(request.body);
    if (!parsed.success) throw httpError(400);
    return cvpResultSchema.parse(calculateCvp(parsed.data));
  });
  server.all("/api/v1/ma/cvp/actuals", async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    jsonOnly(request);
    if (!service) throw httpError(503);
    const parsed = cvpActualsRequestSchema.safeParse(request.body);
    if (!parsed.success) throw httpError(400);
    return cvpActualsResultSchema.parse(await service.actuals(parsed.data));
  });
}
