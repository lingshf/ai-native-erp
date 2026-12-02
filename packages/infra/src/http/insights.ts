import type { FastifyInstance } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import { insightsQuerySchema, insightsSchema } from "@erp/core/contracts/insights";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError } from "./errors.ts";

/** AI-05 (D839): `GET /api/v1/insights?company&month` — fixed rules on read, never AI. */
export function registerInsightsRoutes(
  server: FastifyInstance,
  service: ApplicationServices["insights"] | undefined,
  boundary: LocalFinanceBoundary,
) {
  server.all("/api/v1/insights", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    if (!service) throw httpError(503);
    const parsed = insightsQuerySchema.safeParse(request.query);
    if (!parsed.success) throw httpError(400);
    return insightsSchema.parse(await service.read(parsed.data));
  });
}
