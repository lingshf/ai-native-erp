import type { FastifyInstance, FastifyRequest } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import {
  fxRevaluationCancelConfirmSchema,
  fxRevaluationCancelInputSchema,
  fxRevaluationCancelPreviewSchema,
  fxRevaluationCancelReceiptSchema,
  fxRevaluationConfirmSchema,
  fxRevaluationLinePageSchema,
  fxRevaluationLinesQuerySchema,
  fxRevaluationPreviewInputSchema,
  fxRevaluationPreviewSchema,
  fxRevaluationReceiptSchema,
  fxRevaluationRunIdSchema,
  fxRevaluationRunPageSchema,
  fxRevaluationRunsQuerySchema,
} from "@erp/core/contracts";
import { companyOf, parseFx } from "./fx.ts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { tradeDocumentReady } from "./trade-document-http.ts";

type FxRevaluationApp = ApplicationServices["fxRevaluation"];
type CompanyRoute = { Params: { company: string } };
type RunRoute = { Params: { company: string; run: string } };
const base = "/api/v1/companies/:company/fx-revaluations";

const runOf = (request: FastifyRequest<RunRoute>) =>
  parseFx(fxRevaluationRunIdSchema, request.params.run, "run");
const pageOf = ({ limit, cursor }: { limit?: string; cursor?: string }) => ({
  ...(limit ? { limit: Number(limit) } : {}),
  ...(cursor ? { cursor } : {}),
});

/** FX-07: revaluation preview, confirm, history, lines and cancel (fx design §7). */
export function registerFxRevaluationRoutes(
  server: FastifyInstance,
  service: FxRevaluationApp | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady<FxRevaluationApp>(service);
  server.all<CompanyRoute>(`${base}/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parseFx(fxRevaluationPreviewInputSchema, request.body);
    return fxRevaluationPreviewSchema.parse(
      await app.preview({ company: companyOf(request), ...input }),
    );
  });
  server.all<CompanyRoute>(base, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET") {
      const { scope, ...page } = parseFx(fxRevaluationRunsQuerySchema, request.query);
      const runs = await app.runs(company, { ...(scope ? { scope } : {}), ...pageOf(page) });
      return fxRevaluationRunPageSchema.parse(runs);
    }
    const input = parseFx(fxRevaluationConfirmSchema, request.body);
    const receipt = fxRevaluationReceiptSchema.parse(await app.confirm({ company, ...input }));
    return reply.code(receipt.runId === null ? 200 : 201).send(receipt);
  });
  server.all<RunRoute>(`${base}/:run/lines`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const page = pageOf(parseFx(fxRevaluationLinesQuerySchema, request.query));
    return fxRevaluationLinePageSchema.parse(
      await app.lines(companyOf(request), runOf(request), page),
    );
  });
  server.all<RunRoute>(`${base}/:run/cancel/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parseFx(fxRevaluationCancelInputSchema, request.body);
    const target = { company: companyOf(request), runId: runOf(request), ...input };
    return fxRevaluationCancelPreviewSchema.parse(await app.previewCancel(target));
  });
  server.all<RunRoute>(`${base}/:run/cancel`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parseFx(fxRevaluationCancelConfirmSchema, request.body);
    const target = { company: companyOf(request), runId: runOf(request), ...input };
    const receipt = await app.confirmCancel(target);
    return reply.code(201).send(fxRevaluationCancelReceiptSchema.parse(receipt));
  });
}
