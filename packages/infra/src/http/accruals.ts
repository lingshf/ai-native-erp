import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import { StorageError } from "@erp/core/application/storage";
import type {
  AccrualCreateOutcome,
  AccrualOutcome,
  AccrualPreviewResult,
  AccrualSettleResult,
} from "@erp/core/contracts/accrual";
import {
  accrualConfirmSchema,
  accrualIdSchema,
  accrualRequestSchema,
  accrualSettleCommandSchema,
  accrualSettlePreviewSchema,
  accrualsQuerySchema,
} from "@erp/core/contracts/accrual-schema";
import { companyCodeSchema } from "@erp/core/contracts";
import { httpError, withErrorParams } from "./errors.ts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { body, parsed } from "./route-input.ts";
import { tradeDocumentReady } from "./trade-document-http.ts";

// FG32-B §7 (D1208, D1209): accrual preview, create, list and detail; reverse (R) and void (V),
// each a body-less preview and a confirm carrying the preview's fingerprint.

type AccrualApp = ApplicationServices["accrual"];
type CompanyRoute = { Params: { company: string } };
type AccrualRoute = { Params: { company: string; id: string } };
const base = "/api/v1/companies/:company/accruals";
const actions = { reverse: "reversed", void: "voided" } as const satisfies Record<
  string,
  AccrualOutcome
>;

const companyOf = (request: FastifyRequest<CompanyRoute>) =>
  parsed(companyCodeSchema, request.params.company);
const idOf = (request: FastifyRequest<AccrualRoute>) => parsed(accrualIdSchema, request.params.id);

const collision = () => withErrorParams(httpError(500), { reason: "id_collision" });
/** §6: a unique constraint broken while writing rolls the whole confirm back as an id collision. */
async function confirmed<T>(send: (outcome: T) => unknown, confirm: () => Promise<T>) {
  try {
    return send(await confirm());
  } catch (error) {
    if (error instanceof StorageError && error.code === "CONFLICT") throw collision();
    throw error;
  }
}

/** §4: a refusal is a 409 with its reason and, when it has one, the field (and outcome) it is about. */
function conflict(outcome: { reason: string; field?: string; outcome?: string }) {
  const { reason, field, outcome: settled } = outcome;
  return withErrorParams(httpError(409), {
    reason,
    ...(field ? { field } : {}),
    ...(settled ? { outcome: settled } : {}),
  });
}

function invalid(issues: readonly { path: string; code: string }[]) {
  const [issue] = issues;
  const params: Record<string, string> = issue
    ? { reason: issue.code, path: issue.path }
    : { reason: "invalid" };
  return withErrorParams(httpError(400), params);
}

/** A preview 200 (`invalid` issues included, shown beside their fields); refusals 409. */
function sendPreview(result: AccrualPreviewResult) {
  if (result.status === "conflict") throw conflict(result);
  return result;
}

/** Created 201, replayed 200; an `invalid` confirm names its first issue. */
function sendCreate(reply: FastifyReply, outcome: AccrualCreateOutcome) {
  switch (outcome.status) {
    case "created":
    case "replayed":
      return reply
        .code(outcome.status === "created" ? 201 : 200)
        .send({ accrualId: outcome.accrualId });
    case "invalid":
      throw invalid(outcome.issues);
    case "conflict":
      throw conflict(outcome);
    case "collision":
      throw collision();
  }
}

/** A preview 200; R or V written 201, replayed 200 with the original receipt; refusals 409. */
function sendSettle(reply: FastifyReply, outcome: AccrualSettleResult) {
  switch (outcome.status) {
    case "preview":
      return outcome.preview;
    case "created":
    case "replayed":
      return reply.code(outcome.status === "created" ? 201 : 200).send(outcome.receipt);
    case "conflict":
      throw conflict(outcome);
    case "collision":
      throw collision();
  }
}

function registerSettleRoutes(
  server: FastifyInstance,
  ready: (request: FastifyRequest) => AccrualApp,
  boundary: LocalFinanceBoundary,
  action: keyof typeof actions,
) {
  const outcome = actions[action];
  server.all<AccrualRoute>(`${base}/:id/${action}/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parsed(accrualSettlePreviewSchema, body(request));
    const target = [companyOf(request), idOf(request), outcome] as const;
    return sendSettle(reply, await app.settlePreview(...target, input));
  });
  server.all<AccrualRoute>(`${base}/:id/${action}`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const command = parsed(accrualSettleCommandSchema, body(request));
    const target = [companyOf(request), idOf(request), outcome] as const;
    return confirmed(
      (result: AccrualSettleResult) => sendSettle(reply, result),
      () => app.settle(...target, command),
    );
  });
}

export function registerAccrualRoutes(
  server: FastifyInstance,
  service: AccrualApp | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady<AccrualApp>(service);
  server.all<CompanyRoute>(`${base}/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const input = parsed(accrualRequestSchema, body(request));
    return sendPreview(await ready(request).preview(companyOf(request), input));
  });
  server.all<CompanyRoute>(base, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET") {
      const { cursor } = parsed(accrualsQuerySchema, request.query);
      return app.accruals(company, cursor);
    }
    const input = parsed(accrualConfirmSchema, body(request));
    return confirmed(
      (outcome: AccrualCreateOutcome) => sendCreate(reply, outcome),
      () => app.create(company, input),
    );
  });
  server.all<AccrualRoute>(`${base}/:id`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    return ready(request).accrual(companyOf(request), idOf(request));
  });
  registerSettleRoutes(server, ready, boundary, "reverse");
  registerSettleRoutes(server, ready, boundary, "void");
}
