import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ApplicationServices } from "@erp/core/application";
import { StorageError } from "@erp/core/application/storage";
import {
  bankAccountRequestSchema,
  type BankAccountOutcome,
  bankStatementConfirmSchema,
  type BankStatementConfirmOutcome,
  bankStatementFormSchema,
  bankStatementIdSchema,
  bankStatementQuerySchema,
  bankStatementsQuerySchema,
  bankStatementVoidSchema,
  type BankStatementIssue,
  type BankStatementVoidOutcome,
} from "@erp/core/contracts/bank-statement";
import { companyCodeSchema } from "@erp/core/contracts";
import { httpError, withErrorParams } from "./errors.ts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { body, parsed } from "./route-input.ts";
import { tradeDocumentReady } from "./trade-document-http.ts";

// FG26-A §2–§4: bank accounts, statement preview and import, list, detail and void.

export type BankApp = ApplicationServices["bankStatement"];
export type CompanyRoute = { Params: { company: string } };
export type StatementRoute = { Params: { company: string; id: string } };
export const base = "/api/v1/companies/:company";

export const companyOf = (request: FastifyRequest<CompanyRoute>) =>
  parsed(companyCodeSchema, request.params.company);
export const statementOf = (request: FastifyRequest<StatementRoute>) =>
  parsed(bankStatementIdSchema, request.params.id);

export const refused = (status: 400 | 409 | 422, params: Record<string, string>) =>
  withErrorParams(httpError(status), params);
function issueParams({ code, field, line }: BankStatementIssue): Record<string, string> {
  return {
    reason: code,
    ...(field ? { field } : {}),
    ...(line === undefined ? {} : { line: String(line) }),
  };
}

/** §2: registered 201, replayed 200; an ineligible account 400, a clash 409. */
function sentAccount(reply: FastifyReply, outcome: BankAccountOutcome) {
  if (outcome.status === "invalid") throw refused(400, { reason: outcome.reason });
  if (outcome.status === "conflict") throw refused(409, { reason: outcome.reason });
  return reply.code(outcome.status === "created" ? 201 : 200).send(outcome.account);
}
/** §4: imported 201, replayed 200; the first failed check 400, `stale`/`command_reused` 409. */
function sentStatement(reply: FastifyReply, outcome: BankStatementConfirmOutcome) {
  if (outcome.status === "invalid") throw refused(400, issueParams(outcome.issue));
  if (outcome.status === "conflict") throw refused(409, { reason: outcome.reason });
  return reply.code(outcome.status === "created" ? 201 : 200).send({ id: outcome.id });
}
function sentVoid(outcome: BankStatementVoidOutcome) {
  if (outcome.status === "conflict") throw refused(409, { reason: outcome.reason });
  return outcome.statement;
}

/** A unique constraint broken while writing rolls the command back as an id collision. */
export async function written<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (error instanceof StorageError && error.code === "CONFLICT")
      throw withErrorParams(httpError(500), { reason: "id_collision" });
    throw error;
  }
}

export function registerBankStatementRoutes(
  server: FastifyInstance,
  service: BankApp | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady<BankApp>(service);
  server.all<CompanyRoute>(`${base}/bank-accounts`, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET") return app.accounts(company);
    const input = parsed(bankAccountRequestSchema, body(request));
    return sentAccount(reply, await written(() => app.register(company, input)));
  });
  server.all<CompanyRoute>(`${base}/bank-statements/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const form = parsed(bankStatementFormSchema, body(request));
    return ready(request).preview(companyOf(request), form);
  });
  server.all<CompanyRoute>(`${base}/bank-statements`, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET")
      return app.statements(company, parsed(bankStatementsQuerySchema, request.query));
    const input = parsed(bankStatementConfirmSchema, body(request));
    return sentStatement(reply, await written(() => app.confirm(company, input)));
  });
  server.all<StatementRoute>(`${base}/bank-statements/:id`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const query = parsed(bankStatementQuerySchema, request.query);
    return ready(request).statement(companyOf(request), statementOf(request), query);
  });
  server.all<StatementRoute>(`${base}/bank-statements/:id/void`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    parsed(bankStatementVoidSchema, body(request));
    const target = [companyOf(request), statementOf(request)] as const;
    return sentVoid(await written(() => app.void(...target)));
  });
}
