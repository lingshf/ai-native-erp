import type { FastifyInstance } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import { varianceRequestSchema, varianceResultSchema } from "@erp/core/contracts/variance";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError } from "./errors.ts";

/**
 * FAMA-07 (D863): `POST /api/v1/ma/variance` is read-only. Input rules fail as
 * `api.error.variance.*`; the candidate's journal preview errors come back unchanged.
 */
export function registerVarianceRoutes(
  server: FastifyInstance,
  service: ApplicationServices["variance"] | undefined,
  boundary: LocalFinanceBoundary,
) {
  server.all("/api/v1/ma/variance", async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    if (request.headers["content-type"]?.split(";")[0]?.trim() !== "application/json")
      throw httpError(415);
    if (Object.keys(request.query ?? {}).length) throw httpError(400);
    const parsed = varianceRequestSchema.safeParse(request.body);
    if (!parsed.success) throw httpError(400);
    if (!service) throw httpError(503);
    return varianceResultSchema.parse(await service.calculate(parsed.data));
  });
}
