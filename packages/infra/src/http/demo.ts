import type { FastifyInstance } from "fastify";
import { type ApplicationServices, textbookHostOrder } from "@erp/core/application";
import {
  textbookCatalogueSchema,
  textbookGenerateSchema,
  textbookGeneratedSchema,
} from "@erp/core/contracts/demo-textbook";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { httpError, withErrorParams } from "./errors.ts";

/**
 * FAMA-02b (D842), FAMA-09 (D880): `GET /api/v1/demo/textbook` lists the teaching samples and the
 * sandbox companies hosting them; `POST` creates four sandbox companies `TBnn` (FA-1, FA-2, MA-3,
 * FA-37; D1304) in turn, each posted through the normal services. When posting fails after a company was
 * committed, the error names it (`params.incompleteCompany`, D856 ⑪) and the companies already
 * complete (`params.completedCompanies`, comma-separated, possibly empty; D885); they are kept.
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
    const companies = [];
    for (const host of textbookHostOrder) {
      const company = await service.create(host);
      try {
        companies.push({ company, ...(await service.postSamples(company.code)) });
      } catch (error) {
        const completedCompanies = companies.map((done) => done.company.code).join(",");
        throw withErrorParams(error, { incompleteCompany: company.code, completedCompanies });
      }
    }
    return reply.code(201).send(textbookGeneratedSchema.parse({ companies }));
  });
}
