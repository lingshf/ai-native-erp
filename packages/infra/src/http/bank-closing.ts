import type { FastifyInstance, FastifyReply } from "fastify";
import {
  bankAdjustmentConfirmSchema,
  bankAdjustmentIdSchema,
  type BankAdjustmentOutcome,
  bankAdjustmentRequestSchema,
  bankCompleteSchema,
  type BankCompleteOutcome,
  type BankPostingRefusal,
  bankReopenSchema,
  type BankReopenOutcome,
  bankReversalRequestSchema,
  type BankReversalOutcome,
} from "@erp/core/contracts/bank-closing";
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

// FG26-C §6, §7: adjustments and corrections with their reversal, then completing or reopening a
// statement. A broken rule is 400, a clash with recorded work 409, and a sum outside ±MAX 422
// `amount_range` (D1186). Lists travel in params as text: `1,4` or `S-03:1,4;S-04:2`.

const listed = (numbers: readonly number[]) => numbers.join(",");

function refusal(outcome: BankPostingRefusal): never {
  if (outcome.status === "invalid") throw refused(400, { reason: outcome.reason });
  const { reason, adjustments } = outcome;
  throw refused(409, adjustments ? { reason, adjustments: adjustments.join(",") } : { reason });
}
/** A preview 200; a posting 201, its replay 200. */
function sentPosting(reply: FastifyReply, outcome: BankAdjustmentOutcome | BankReversalOutcome) {
  if (outcome.status === "invalid" || outcome.status === "conflict") return refusal(outcome);
  if (outcome.status === "preview") return outcome.preview;
  return reply.code(outcome.status === "created" ? 201 : 200).send(outcome.receipt);
}
function completeParams(
  outcome: Exclude<BankCompleteOutcome, { status: "completed" }>,
): Record<string, string> {
  switch (outcome.reason) {
    case "previous_invalid": {
      const statements = outcome.statements.map(
        ({ number, lines }) => `${number}:${listed(lines)}`,
      );
      return { reason: outcome.reason, statements: statements.join(";") };
    }
    case "unmatched_lines": {
      const owing = outcome.lines.filter((line) => line.reverseRequired);
      return {
        reason: outcome.reason,
        lines: listed(outcome.lines.map((line) => line.lineNo)),
        reverseRequired: listed(owing.map((line) => line.lineNo)),
      };
    }
    case "reconcile_difference":
      return { reason: outcome.reason, difference: outcome.difference };
    default:
      return { reason: outcome.reason };
  }
}
function sentComplete(outcome: BankCompleteOutcome) {
  if (outcome.status === "completed") return outcome.snapshot;
  throw refused(outcome.status === "unprocessable" ? 422 : 409, completeParams(outcome));
}
function sentReopen(outcome: BankReopenOutcome) {
  if (outcome.status === "conflict") throw refused(409, { reason: outcome.reason });
  return { reopened: true } as const;
}

export function registerBankClosingRoutes(
  server: FastifyInstance,
  service: BankApp | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady<BankApp>(service);
  server.all<CompanyRoute>(`${base}/bank-adjustments/preview`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const input = parsed(bankAdjustmentRequestSchema, body(request));
    return sentPosting(reply, await ready(request).adjustmentPreview(companyOf(request), input));
  });
  server.all<CompanyRoute>(`${base}/bank-adjustments`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parsed(bankAdjustmentConfirmSchema, body(request));
    const company = companyOf(request);
    return sentPosting(reply, await written(() => app.adjust(company, input)));
  });
  server.all<StatementRoute>(`${base}/bank-adjustments/:id/reverse`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parsed(bankReversalRequestSchema, body(request));
    const target = [companyOf(request), parsed(bankAdjustmentIdSchema, request.params.id)] as const;
    return sentPosting(reply, await written(() => app.reverse(...target, input)));
  });
  server.all<StatementRoute>(`${base}/bank-statements/:id/complete`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    parsed(bankCompleteSchema, body(request));
    const target = [companyOf(request), statementOf(request)] as const;
    return sentComplete(await written(() => app.complete(...target)));
  });
  server.all<StatementRoute>(`${base}/bank-statements/:id/reopen`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const input = parsed(bankReopenSchema, body(request));
    const target = [companyOf(request), statementOf(request)] as const;
    return sentReopen(await written(() => app.reopen(...target, input)));
  });
}
