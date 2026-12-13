import type { FastifyInstance } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import {
  cashForecastQuerySchema,
  cashForecastResultSchema,
} from "@erp/core/contracts/cash-forecast";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { parse, tradeDocumentReady } from "./trade-document-http.ts";

/** FG27-A (D1185): the read-only cash forecast; nothing is written or saved. */
export function registerCashForecastRoutes(
  server: FastifyInstance,
  service: ApplicationServices["cashForecast"] | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady(service);
  server.all("/api/v1/cash-forecast", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const query = parse(cashForecastQuerySchema, request.query);
    return cashForecastResultSchema.parse(await app.cashForecast(query));
  });
}
