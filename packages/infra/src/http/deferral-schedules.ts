import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import { StorageError } from "@erp/core/application/storage";
import type {
  DeferralCreateOutcome,
  DeferralPeriodOutcome,
} from "@erp/core/contracts/deferral-schedule";
import {
  deferralPeriodCommandSchema,
  deferralScheduleConfirmSchema,
  deferralScheduleIdSchema,
  deferralScheduleRequestSchema,
  deferralSchedulesQuerySchema,
} from "@erp/core/contracts/deferral-schedule-schema";
import { companyCodeSchema } from "@erp/core/contracts";
import { httpError, withErrorParams } from "./errors.ts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { body, parsed } from "./route-input.ts";
import { tradeDocumentReady } from "./trade-document-http.ts";

// FG32-A §9 (D1197): schedule preview, create, list and detail; each period's post and reverse,
// where `approve` tells the preview from the confirm.

type DeferralApp = ApplicationServices["deferralSchedule"];
type CompanyRoute = { Params: { company: string } };
type ScheduleRoute = { Params: { company: string; id: string } };
type PeriodRoute = { Params: { company: string; id: string; period: string } };
const base = "/api/v1/companies/:company/deferral-schedules";

const companyOf = (request: FastifyRequest<CompanyRoute>) =>
  parsed(companyCodeSchema, request.params.company);
const idOf = (request: FastifyRequest<ScheduleRoute>) =>
  parsed(deferralScheduleIdSchema, request.params.id);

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

/** Created 201, replayed 200; an `invalid` confirm names its first issue. */
function sendCreate(reply: FastifyReply, outcome: DeferralCreateOutcome) {
  switch (outcome.status) {
    case "created":
    case "replayed":
      return reply
        .code(outcome.status === "created" ? 201 : 200)
        .send({ scheduleId: outcome.scheduleId });
    case "invalid": {
      const [issue] = outcome.issues;
      const params: Record<string, string> = issue
        ? { reason: issue.code, path: issue.path }
        : { reason: "invalid" };
      throw withErrorParams(httpError(400), params);
    }
    case "conflict":
      throw withErrorParams(httpError(409), { reason: outcome.reason });
  }
}

/** A preview 200; a posting or reversal written 201, replayed 200; refusals 409 with their reason. */
function sendPeriod(reply: FastifyReply, outcome: DeferralPeriodOutcome) {
  switch (outcome.status) {
    case "preview":
      return outcome.preview;
    case "created":
    case "replayed":
      return reply.code(outcome.status === "created" ? 201 : 200).send(outcome.receipt);
    case "conflict": {
      const { reason, period } = outcome;
      throw withErrorParams(httpError(409), { reason, ...(period ? { period } : {}) });
    }
    case "periodNotFound":
      throw withErrorParams(httpError(404), { reason: "period_not_found" });
    case "collision":
      throw collision();
  }
}

function registerPeriodRoute(
  server: FastifyInstance,
  ready: (request: FastifyRequest) => DeferralApp,
  boundary: LocalFinanceBoundary,
  action: "post" | "reverse",
) {
  server.all<PeriodRoute>(`${base}/:id/periods/:period/${action}`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const command = parsed(deferralPeriodCommandSchema, body(request) ?? {});
    const target = [companyOf(request), idOf(request), request.params.period] as const;
    return confirmed(
      (outcome: DeferralPeriodOutcome) => sendPeriod(reply, outcome),
      () => app[action](...target, command),
    );
  });
}

export function registerDeferralScheduleRoutes(
  server: FastifyInstance,
  service: DeferralApp | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady<DeferralApp>(service);
  server.all<CompanyRoute>(`${base}/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const input = parsed(deferralScheduleRequestSchema, body(request));
    return ready(request).preview(companyOf(request), input);
  });
  server.all<CompanyRoute>(base, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET") {
      const { cursor } = parsed(deferralSchedulesQuerySchema, request.query);
      return app.schedules(company, cursor);
    }
    const input = parsed(deferralScheduleConfirmSchema, body(request));
    return confirmed(
      (outcome: DeferralCreateOutcome) => sendCreate(reply, outcome),
      () => app.create(company, input),
    );
  });
  server.all<ScheduleRoute>(`${base}/:id`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    return ready(request).schedule(companyOf(request), idOf(request));
  });
  registerPeriodRoute(server, ready, boundary, "post");
  registerPeriodRoute(server, ready, boundary, "reverse");
}
