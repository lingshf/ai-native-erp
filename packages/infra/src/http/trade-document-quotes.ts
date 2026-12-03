import type { FastifyInstance } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import {
  companyCodeSchema,
  tradeBusinessDaySchema,
  tradeCompanyQuerySchema,
  tradeOrderPreviewSchema,
  tradeOrderSchema,
  tradeQuoteCommandSchema,
  tradeQuoteConvertBodySchema,
  tradeQuoteListQuerySchema,
  tradeQuotePageSchema,
  tradeQuoteSaveSchema,
  tradeQuoteSchema,
} from "@erp/core/contracts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { parse, tradeDocumentReady } from "./trade-document-http.ts";

type QuoteRoute = { Params: { quoteId: string } };

/** QUO-01 sales quotes: list, add, preview, read and convert to an order; the business day. */
export function registerTradeQuoteRoutes(
  server: FastifyInstance,
  service: ApplicationServices["tradeQuotes"] | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady(service);
  server.all("/api/v1/trade/business-day", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const businessDay = await ready(request).currentBusinessDay();
    return tradeBusinessDaySchema.parse({ businessDay });
  });
  server.all("/api/v1/trade/quotes", async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    if (request.method === "GET") {
      const { company, limit, cursor } = parse(tradeQuoteListQuerySchema, request.query);
      const page = await app.listQuotes(company, {
        limit: Number(limit),
        ...(cursor ? { cursor } : {}),
      });
      return tradeQuotePageSchema.parse(page);
    }
    const { aiFilled, ...command } = parse(tradeQuoteSaveSchema, request.body);
    const quote = await app.createQuote(command, aiFilled);
    return reply.code(201).send(tradeQuoteSchema.parse(quote));
  });
  server.all("/api/v1/trade/quotes/preview", async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const preview = await app.previewQuote(parse(tradeQuoteCommandSchema, request.body));
    return tradeOrderPreviewSchema.parse(preview);
  });
  server.all<QuoteRoute>("/api/v1/trade/quotes/:quoteId", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const { company } = parse(tradeCompanyQuerySchema, request.query);
    const quoteId = parse(companyCodeSchema, request.params.quoteId);
    return tradeQuoteSchema.parse(await app.quote(company, quoteId));
  });
  server.all<QuoteRoute>("/api/v1/trade/quotes/:quoteId/convert", async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const quoteId = parse(companyCodeSchema, request.params.quoteId);
    const body = parse(tradeQuoteConvertBodySchema, request.body);
    const order = await app.convertQuote({ ...body, quoteId });
    return reply.code(201).send(tradeOrderSchema.parse(order));
  });
}
