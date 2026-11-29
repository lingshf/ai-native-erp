import type { FastifyInstance } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import {
  companyCodeSchema,
  inventoryBalanceQuerySchema,
  inventoryBalanceSchema,
  inventoryLayerPageSchema,
  inventoryLayerQuerySchema,
  inventoryListQuerySchema,
  inventoryMovementPageSchema,
  inventoryMovementQuerySchema,
  inventoryPageSchema,
} from "@erp/core/contracts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { parse, tradeDocumentReady } from "./trade-document-http.ts";

type ProductRoute = { Params: { product: string } };
type Optional = { asOf?: string | undefined; cursor?: string | undefined };

/** Turns the parsed query into service input: numeric limit, absent optionals left out. */
function pageQuery<T extends Optional & { limit: string }>(query: T) {
  const { limit, asOf, cursor, ...rest } = query;
  return {
    ...rest,
    limit: Number(limit),
    ...(asOf ? { asOf } : {}),
    ...(cursor ? { cursor } : {}),
  };
}

/** INV-06 read-only inventory: balances list, one balance, its movement ledger and open layers. */
export function registerInventoryRoutes(
  server: FastifyInstance,
  service: ApplicationServices["inventory"] | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady(service);
  const product = (raw: string) => parse(companyCodeSchema, raw);
  server.all("/api/v1/trade/inventory", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const { company, ...query } = pageQuery(parse(inventoryListQuerySchema, request.query));
    return inventoryPageSchema.parse(await app.balances(company, query));
  });
  server.all<ProductRoute>("/api/v1/trade/inventory/:product", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const { company, asOf } = parse(inventoryBalanceQuerySchema, request.query);
    const balance = await app.balance(company, product(request.params.product), asOf);
    return inventoryBalanceSchema.parse(balance);
  });
  server.all<ProductRoute>("/api/v1/trade/inventory/:product/movements", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const { company, ...query } = pageQuery(parse(inventoryMovementQuerySchema, request.query));
    const page = await app.movements(company, product(request.params.product), query);
    return inventoryMovementPageSchema.parse(page);
  });
  server.all<ProductRoute>("/api/v1/trade/inventory/:product/layers", async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const { company, ...query } = pageQuery(parse(inventoryLayerQuerySchema, request.query));
    const page = await app.layers(company, product(request.params.product), query);
    return inventoryLayerPageSchema.parse(page);
  });
}
