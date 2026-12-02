import type { FastifyInstance, FastifyRequest } from "fastify";
import { calculateCvp, type ApplicationServices } from "@erp/core/application";
import {
  cvpActualsRequestSchema,
  cvpActualsResultSchema,
  cvpInputsSchema,
  cvpResultSchema,
} from "@erp/core/contracts/management-accounting";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError } from "./errors.ts";

function jsonOnly(request: FastifyRequest) {
  if (request.headers["content-type"]?.split(";")[0]?.trim() !== "application/json")
    throw httpError(415);
  if (Object.keys(request.query ?? {}).length) throw httpError(400);
}

/**
 * FAMA-03 (D857): `POST /api/v1/ma/cvp` is a pure calculation (no company, never 503);
 * `POST /api/v1/ma/cvp/actuals` reads one product's month from the books. Both are read-only.
 */
export function registerManagementAccountingRoutes(
  server: FastifyInstance,
  service: ApplicationServices["managementAccounting"] | undefined,
  boundary: LocalFinanceBoundary,
) {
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
