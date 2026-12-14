import { DomainError } from "@erp/core/domain";
import type { BankStatementSummary } from "../bank-statement-summary.ts";
import { money } from "../bank-statement-shared.ts";
import type { MasterDataRepository } from "../master-data.ts";
import type { AiInterpretContext, AiInterpretRequest, InterpretReaders } from "./index.ts";
import {
  bankStatementClaimsInstruction,
  bankStatementState,
} from "./bank-statement-instructions.ts";

/** FG26-C §10: the statement's counts and figures, read from the ledger on the interpretation's read. */
export interface BankStatementReader {
  bankStatementSummaryOn(
    repo: MasterDataRepository,
    company: string,
    id: string,
  ): Promise<BankStatementSummary>;
}

/** §10: only the statement's id; the server reads everything else. */
export interface BankStatementInterpretScope {
  readonly kind: "bankStatement";
  readonly statementId: string;
}

type Figure = keyof BankStatementSummary["figures"];

/**
 * FG26-C `bankStatement` (§10): the only keys sent. No account name or code, statement number,
 * line reference / description / bank reference, voucher id or counterparty.
 */
export interface BankStatementInterpretContext {
  readonly scope: "bankStatement";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly status: BankStatementSummary["status"];
  readonly hasInvalidated: boolean;
  readonly counts: BankStatementSummary["counts"];
  readonly figures: Readonly<Record<Figure, string>>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

/** The service's own guard; the route's strict contract holds the same rule. */
export function acceptsBankStatement({ scope }: AiInterpretRequest): boolean {
  return scope.kind === "bankStatement" && UUID.test(scope.statementId);
}

type Shared = Pick<BankStatementInterpretContext, "teaching" | "language">;

/** The whitelisted context of a statement summary, amounts as plain decimal text. */
export function bankStatementContextOf(
  summary: BankStatementSummary,
  { teaching, language }: Shared,
): BankStatementInterpretContext {
  const { figures, counts } = summary;
  const shown = Object.fromEntries(
    Object.entries(figures).map(([key, minor]) => [key, money(minor)]),
  ) as Record<Figure, string>;
  return {
    scope: "bankStatement",
    teaching,
    language,
    status: summary.status,
    hasInvalidated: counts.invalidated > 0,
    counts,
    figures: shown,
  };
}

/**
 * Reads the summary; its 404 and 422 `amount_range` pass through before any context exists. A
 * voided statement has nothing left to reconcile, so it is NOT_FOUND like an unknown one.
 */
export async function readBankStatementContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
  _clock?: unknown,
  readers?: InterpretReaders,
): Promise<BankStatementInterpretContext> {
  if (input.scope.kind !== "bankStatement") throw new TypeError("bankStatement scope expected");
  if (!readers?.bankStatement) throw new TypeError("bankStatement needs the statement reader");
  const summary = await readers.bankStatement.bankStatementSummaryOn(
    repo,
    input.company,
    input.scope.statementId,
  );
  if (summary.status === "voided") throw new DomainError("NOT_FOUND");
  return bankStatementContextOf(summary, input);
}

/** FG26-C (§10): the registry entry; one statement is one row. */
export const bankStatementScope = {
  accepts: acceptsBankStatement,
  read: readBankStatementContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "bankStatement"
      ? bankStatementClaimsInstruction(context, bankStatementState(context))
      : "",
};
