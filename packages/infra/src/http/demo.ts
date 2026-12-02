import type { FastifyInstance } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import {
  textbookCatalogueSchema,
  textbookGenerateSchema,
  textbookGeneratedSchema,
} from "@erp/core/contracts/demo-textbook";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError } from "./errors.ts";

/**
 * FAMA-02b (D842): `GET /api/v1/demo/textbook` lists the teaching samples; `POST` creates a new
 * sandbox company `TBnn` with every sample posted through the normal journal services.
 */
export function registerDemoRoutes(
  server: FastifyInstance,
  service: ApplicationServices["textbook"] | undefined,
  boundary: LocalFinanceBoundary,
): void {
  server.all("/api/v1/demo/textbook", async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const query = request.query;
    if (typeof query !== "object" || query === null || Object.keys(query).length)
      throw httpError(400);
    if (request.method === "POST") {
      if (request.headers["content-type"]?.split(";")[0]?.trim() !== "application/json")
        throw httpError(415);
      if (!textbookGenerateSchema.safeParse(request.body).success) throw httpError(400);
    }
    if (!service) throw httpError(503);
    if (request.method === "GET") return textbookCatalogueSchema.parse(await service.catalogue());
    return reply.code(201).send(textbookGeneratedSchema.parse(await service.generate()));
  });
}
