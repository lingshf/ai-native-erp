import type { FastifyInstance } from "fastify";
import {
  cashForecastQuerySchema,
  cashForecastResultSchema,
} from "@erp/core/contracts/cash-forecast";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { parse, type TradeDocumentReady } from "./trade-document-http.ts";

/** FG27-A (D1185): the read-only cash forecast; nothing is written or saved. */
export function registerCashForecastRoutes(
  server: FastifyInstance,
  ready: TradeDocumentReady,
  boundary: LocalFinanceBoundary,
): void {
  server.all("/api/v1/cash-forecast", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const query = parse(cashForecastQuerySchema, request.query);
    return cashForecastResultSchema.parse(await app.cashForecast(query));
  });
}
