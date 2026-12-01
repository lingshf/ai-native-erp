import type { FastifyInstance, FastifyRequest } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import type {
  InventoryCountPreview,
  InventoryCountRecord,
} from "@erp/core/application/inventory-counts";
import type { ContractSchema } from "@erp/core/contracts";
import {
  type InventoryCountApproveInput,
  type InventoryCountCancelInput,
  inventoryCountApproveSchema,
  inventoryCountCancelSchema,
  inventoryCountCompanyQuerySchema,
  inventoryCountIdSchema,
  inventoryCountLinePageSchema,
  inventoryCountLinesQuerySchema,
  inventoryCountListQuerySchema,
  inventoryCountPageSchema,
  inventoryCountPreviewSchema,
  inventoryCountRejectSchema,
  inventoryCountSchema,
  inventoryCountSubmitSchema,
} from "@erp/core/contracts/inventory-counts";
import { tradeDocumentError } from "@erp/core/domain";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { tradeDocumentReady } from "./trade-document-http.ts";

type InventoryCountApp = ApplicationServices["inventoryCounts"];
type CountRoute = { Params: { count: string } };
const base = "/api/v1/trade/inventory-counts";

/**
 * Parses against the contract; a violation is a 400 at the first issue's path, so the service is
 * never called (INV-AC-37). The only custom issue is the duplicate product.
 */
function parseCount<T>(schema: ContractSchema<T>, value: unknown, fallback = "form"): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  tradeDocumentError(
    issue?.path.join(".") || fallback,
    issue?.code === "custom" ? "duplicate" : "shape",
  );
}
const countIdOf = (request: FastifyRequest<CountRoute>) =>
  parseCount(inventoryCountIdSchema, request.params.count, "count");
const pageOf = ({ limit, cursor }: { limit: string; cursor?: string }) => ({
  limit: Number(limit),
  ...(cursor ? { cursor } : {}),
});

/** INV-17b: stocktake submit, reads, approve, reject and cancel (INV-17 decision 1). */
export function registerInventoryCountRoutes(
  server: FastifyInstance,
  service: InventoryCountApp | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady<InventoryCountApp>(service);
  server.all(base, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    if (request.method === "GET") {
      const { company, status, ...page } = parseCount(inventoryCountListQuerySchema, request.query);
      const counts = await app.list(company, {
        ...(status ? { state: status } : {}),
        ...pageOf(page),
      });
      return inventoryCountPageSchema.parse(counts);
    }
    const command = parseCount(inventoryCountSubmitSchema, request.body);
    return reply.code(201).send(inventoryCountSchema.parse(await app.submit(command)));
  });
  server.all<CountRoute>(`${base}/:count`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const { company } = parseCount(inventoryCountCompanyQuerySchema, request.query);
    return inventoryCountSchema.parse(await app.detail(company, countIdOf(request)));
  });
  server.all<CountRoute>(`${base}/:count/lines`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const query = parseCount(inventoryCountLinesQuerySchema, request.query);
    const { company, onlyDifferences, ...page } = query;
    const lines = await app.lines(company, countIdOf(request), {
      onlyDifferences: onlyDifferences === "true",
      ...pageOf(page),
    });
    return inventoryCountLinePageSchema.parse(lines);
  });
  registerPostingRoutes(server, ready, boundary, approval);
  registerPostingRoutes(server, ready, boundary, cancellation);
  server.all<CountRoute>(`${base}/:count/reject`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parseCount(inventoryCountRejectSchema, request.body);
    const rejected = await app.reject({ ...input, countId: countIdOf(request) });
    return inventoryCountSchema.parse(rejected);
  });
}

/** One posting action and its preview: both parse the same input; the action needs the fingerprint. */
interface Posting<I> {
  readonly action: "approve" | "cancel";
  readonly input: ContractSchema<I>;
  readonly preview: (app: InventoryCountApp, command: Counted<I>) => Promise<InventoryCountPreview>;
  readonly post: (app: InventoryCountApp, command: Counted<I>) => Promise<InventoryCountRecord>;
}
type Counted<I> = I & { readonly countId: string };
const approval: Posting<InventoryCountApproveInput> = {
  action: "approve",
  input: inventoryCountApproveSchema,
  preview: (app, command) => app.previewApprove(command),
  post: (app, command) => app.approve(command),
};
const cancellation: Posting<InventoryCountCancelInput> = {
  action: "cancel",
  input: inventoryCountCancelSchema,
  preview: (app, command) => app.previewCancel(command),
  post: (app, command) => app.cancel(command),
};

function registerPostingRoutes<I>(
  server: FastifyInstance,
  ready: (request: FastifyRequest) => InventoryCountApp,
  boundary: LocalFinanceBoundary,
  posting: Posting<I>,
): void {
  const commandOf = (request: FastifyRequest<CountRoute>): Counted<I> => ({
    ...parseCount(posting.input, request.body),
    countId: countIdOf(request),
  });
  server.all<CountRoute>(`${base}/:count/${posting.action}/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    return inventoryCountPreviewSchema.parse(await posting.preview(app, commandOf(request)));
  });
  server.all<CountRoute>(`${base}/:count/${posting.action}`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    return inventoryCountSchema.parse(await posting.post(app, commandOf(request)));
  });
}
