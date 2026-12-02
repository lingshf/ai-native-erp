import type { FastifyInstance } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import { journalDraftSchema } from "@erp/core/contracts/journals";
import {
  allocationRequestSchema,
  segmentsQuerySchema,
  segmentsSchema,
} from "@erp/core/contracts/management-segments";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError } from "./errors.ts";
import { jsonOnly } from "./management-accounting.ts";

/**
 * FAMA-06 (D862): `GET /api/v1/ma/segments` is the departmental P&L; `POST /api/v1/ma/allocation`
 * returns an unsaved journal candidate. Both only read.
 */
export function registerSegmentsRoutes(
  server: FastifyInstance,
  service: ApplicationServices["segments"] | undefined,
  boundary: LocalFinanceBoundary,
) {
  server.all("/api/v1/ma/segments", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    if (!service) throw httpError(503);
    const parsed = segmentsQuerySchema.safeParse(request.query);
    if (!parsed.success) throw httpError(400);
    return segmentsSchema.parse(await service.read(parsed.data));
  });
  server.all("/api/v1/ma/allocation", async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    jsonOnly(request);
    if (!service) throw httpError(503);
    const parsed = allocationRequestSchema.safeParse(request.body);
    if (!parsed.success) throw httpError(400);
    return journalDraftSchema.parse(await service.allocate(parsed.data));
  });
}
