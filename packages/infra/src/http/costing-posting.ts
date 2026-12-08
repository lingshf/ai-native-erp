import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import { StorageError } from "@erp/core/application/storage";
import type { CostingConfirmOutcome } from "@erp/core/contracts/costing-posting";
import {
  costingPostingConfirmSchema,
  costingPostingRequestSchema,
  costingReversalConfirmSchema,
  costingReversalRequestSchema,
  costingRunIdSchema,
  costingRunsQuerySchema,
} from "@erp/core/contracts/costing-posting-schema";
import { companyCodeSchema } from "@erp/core/contracts";
import { httpError, withErrorParams } from "./errors.ts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { tradeDocumentReady } from "./trade-document-http.ts";

// GL-COST-01 §5: cost posting preview, confirm, list, detail and reversal.

type CostingApp = ApplicationServices["costingPosting"];
type CompanyRoute = { Params: { company: string } };
type RunRoute = { Params: { company: string; run: string } };
const base = "/api/v1/companies/:company/costing-postings";

function parsed<T>(
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
  value: unknown,
): T {
  const result = schema.safeParse(value);
  if (!result.success) throw httpError(400);
  return result.data;
}
function body(request: FastifyRequest): unknown {
  if (request.headers["content-type"]?.split(";")[0]?.trim() !== "application/json")
    throw httpError(415);
  return request.body;
}
const companyOf = (request: FastifyRequest<CompanyRoute>) =>
  parsed(companyCodeSchema, request.params.company);
const runOf = (request: FastifyRequest<RunRoute>) => parsed(costingRunIdSchema, request.params.run);

/** §5: written 201, replayed 200; an `invalid` confirm names its first issue. */
function sendOutcome(reply: FastifyReply, outcome: CostingConfirmOutcome) {
  switch (outcome.status) {
    case "posted": {
      const { runId, journalId, created } = outcome;
      return reply.code(created ? 201 : 200).send({ runId, journalId });
    }
    case "invalid": {
      const [issue] = outcome.issues;
      const params: Record<string, string> = issue
        ? { reason: issue.code, path: issue.path }
        : { reason: "invalid" };
      throw withErrorParams(httpError(400), params);
    }
    case "conflict": {
      const { reason, runId } = outcome;
      throw withErrorParams(httpError(409), { reason, ...(runId ? { runId } : {}) });
    }
    case "collision":
      throw collision();
  }
}
const collision = () => withErrorParams(httpError(500), { reason: "id_collision" });

/** §5: a unique constraint broken while writing rolls the whole confirm back as an id collision. */
async function confirmed(reply: FastifyReply, confirm: () => Promise<CostingConfirmOutcome>) {
  try {
    return sendOutcome(reply, await confirm());
  } catch (error) {
    if (error instanceof StorageError && error.code === "CONFLICT") throw collision();
    throw error;
  }
}

export function registerCostingPostingRoutes(
  server: FastifyInstance,
  service: CostingApp | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady<CostingApp>(service);
  server.all<CompanyRoute>(`${base}/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const input = parsed(costingPostingRequestSchema, body(request));
    return ready(request).preview(companyOf(request), input);
  });
  server.all<CompanyRoute>(base, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET") {
      const { cursor } = parsed(costingRunsQuerySchema, request.query);
      return app.runs(company, cursor);
    }
    const input = parsed(costingPostingConfirmSchema, body(request));
    return confirmed(reply, () => app.confirm(company, input));
  });
  server.all<RunRoute>(`${base}/:run`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    return ready(request).run(companyOf(request), runOf(request));
  });
  server.all<RunRoute>(`${base}/:run/reversal/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const input = parsed(costingReversalRequestSchema, body(request));
    return ready(request).previewReversal(companyOf(request), runOf(request), input);
  });
  server.all<RunRoute>(`${base}/:run/reversal`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parsed(costingReversalConfirmSchema, body(request));
    const target = [companyOf(request), runOf(request)] as const;
    return confirmed(reply, () => app.confirmReversal(...target, input));
  });
}
