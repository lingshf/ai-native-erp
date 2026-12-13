import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  type BankAutoMatchOutcome,
  bankLineNoSchema,
  bankCandidatesQuerySchema,
  bankMatchCommandSchema,
  bankMatchIdSchema,
  type BankMatchOutcome,
  bankMatchRequestSchema,
  bankReconciliationQuerySchema,
  type BankReconciliationOutcome,
  type BankUnmatchOutcome,
} from "@erp/core/contracts/bank-matching";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { body, parsed } from "./route-input.ts";
import { tradeDocumentReady } from "./trade-document-http.ts";
import {
  type BankApp,
  base,
  type CompanyRoute,
  companyOf,
  refused,
  type StatementRoute,
  statementOf,
  written,
} from "./bank-statements.ts";

// FG26-B §5, §7: automatic match, a line's candidates, manual match, unmatch, and the read-only
// reconciliation view. A broken match rule is 400, a clash with recorded work 409, and a sum
// outside ±MAX 422 `amount_range` (D1186).

type LineRoute = { Params: { company: string; id: string; lineNo: string } };

function sentAutoMatch(outcome: BankAutoMatchOutcome) {
  if (outcome.status === "conflict") throw refused(409, { reason: outcome.reason });
  return outcome.result;
}
function sentMatch(reply: FastifyReply, outcome: BankMatchOutcome) {
  if (outcome.status === "invalid") throw refused(400, { reason: outcome.reason });
  if (outcome.status === "conflict") {
    const { reason, adjustments } = outcome;
    throw refused(409, adjustments ? { reason, adjustments: adjustments.join(",") } : { reason });
  }
  return reply.code(201).send(outcome.match);
}
function sentUnmatch(outcome: BankUnmatchOutcome) {
  if (outcome.status === "conflict") throw refused(409, { reason: outcome.reason });
  return { unmatched: true } as const;
}
function sentReconciliation(outcome: BankReconciliationOutcome) {
  if (outcome.status === "invalid") throw refused(422, { reason: outcome.reason });
  return outcome.reconciliation;
}

const lineOf = (request: FastifyRequest<LineRoute>) =>
  parsed(bankLineNoSchema, request.params.lineNo);

export function registerBankMatchingRoutes(
  server: FastifyInstance,
  service: BankApp | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady<BankApp>(service);
  server.all<StatementRoute>(`${base}/bank-statements/:id/auto-match`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    parsed(bankMatchCommandSchema, body(request));
    const target = [companyOf(request), statementOf(request)] as const;
    return sentAutoMatch(await written(() => app.autoMatch(...target)));
  });
  server.all<LineRoute>(
    `${base}/bank-statements/:id/lines/:lineNo/candidates`,
    async (request, reply) => {
      boundary.assert(request, reply, ["GET"]);
      const query = parsed(bankCandidatesQuerySchema, request.query);
      const target = { id: statementOf(request), lineNo: lineOf(request) };
      return ready(request).candidates(companyOf(request), target, query);
    },
  );
  server.all<CompanyRoute>(`${base}/bank-matches`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parsed(bankMatchRequestSchema, body(request));
    const company = companyOf(request);
    return sentMatch(reply, await written(() => app.match(company, input)));
  });
  server.all<StatementRoute>(`${base}/bank-matches/:id/unmatch`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    parsed(bankMatchCommandSchema, body(request));
    const target = [companyOf(request), parsed(bankMatchIdSchema, request.params.id)] as const;
    return sentUnmatch(await written(() => app.unmatch(...target)));
  });
  server.all<StatementRoute>(
    `${base}/bank-statements/:id/reconciliation`,
    async (request, reply) => {
      boundary.assert(request, reply, ["GET"]);
      const query = parsed(bankReconciliationQuerySchema, request.query);
      const target = [companyOf(request), statementOf(request)] as const;
      return sentReconciliation(await ready(request).reconciliation(...target, query));
    },
  );
}
