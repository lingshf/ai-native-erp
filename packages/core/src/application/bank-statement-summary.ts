import { DomainError } from "@erp/core/domain";
import type { BankLineStatus, BankMatchRule } from "@erp/core/contracts/bank-matching";
import type { BankStatementStatus } from "@erp/core/contracts/bank-statement";
import { matchScope } from "./bank-match-commands.ts";
import { bankLineStates, reconcileFigures } from "./bank-match-reads.ts";
import type { BankStatementScope, StoredBankStatement } from "./bank-statement-repository.ts";
import { requiredStatement } from "./bank-statement-shared.ts";
import type { MasterDataRepository } from "./master-data.ts";

// FG26-C §10: one statement's counts and figures for the ✦ `bankStatement` scope — read from the
// ledger, with nothing that names an account, a statement, a line or a voucher.

/** §10: a statement figure past ±MAX; the ✦ request answers 422 and the model is never called. */
export class BankAmountRangeError extends DomainError {
  readonly statusCode = 422;
  readonly reason = "amount_range";
  constructor() {
    super("INVALID_INPUT");
  }
}

export interface BankStatementCounts {
  readonly lines: number;
  readonly matchedBy: Readonly<Record<BankMatchRule, number>>;
  readonly unmatched: number;
  readonly ambiguous: number;
  readonly contended: number;
  readonly invalidated: number;
}

/** Minor units; deposits and withdrawals are both positive totals. */
export interface BankStatementFigures {
  readonly opening: bigint;
  readonly closing: bigint;
  readonly deposits: bigint;
  readonly withdrawals: bigint;
  readonly bEnd: bigint;
  readonly tOut: bigint;
  readonly tAhead: bigint;
  readonly difference: bigint;
}

export interface BankStatementSummary {
  readonly status: BankStatementStatus;
  readonly counts: BankStatementCounts;
  readonly figures: BankStatementFigures;
}

/**
 * The store hands every transaction one repository carrying all ports; the ✦ read is typed by its
 * own port, so check for the bank port before using it (a missing one is a wiring error).
 */
export function bankScopeOf(repo: MasterDataRepository): BankStatementScope {
  const scope = repo as Partial<BankStatementScope> & MasterDataRepository;
  if (typeof scope.reconciliationSums !== "function" || typeof scope.bankStatement !== "function")
    throw new TypeError("the read has no bank statement port");
  return scope as BankStatementScope;
}

const countOf = (statuses: readonly BankLineStatus[], wanted: BankLineStatus) =>
  statuses.filter((status) => status === wanted).length;

async function lineCounts(
  repo: BankStatementScope,
  company: string,
  statement: StoredBankStatement,
): Promise<BankStatementCounts> {
  const statuses = [...(await bankLineStates(repo, company, statement)).values()].map(
    (state) => state.status,
  );
  const matches = await repo.validBankMatches(company, statement.id);
  const matchedBy = { reference: 0, amountDate: 0, manual: 0, adjustment: 0, correction: 0 };
  for (const { rule } of matches) matchedBy[rule] += 1;
  return {
    lines: statement.lineCount,
    matchedBy,
    unmatched: statement.lineCount - matches.length,
    ambiguous: countOf(statuses, "ambiguous"),
    contended: countOf(statuses, "contended"),
    invalidated: countOf(statuses, "invalidated"),
  };
}

async function lineTotals(repo: BankStatementScope, company: string, id: string, count: number) {
  let deposits = 0n;
  let withdrawals = 0n;
  for (const { amountMinor } of await repo.bankStatementLines(company, id, 0, count)) {
    if (amountMinor > 0) deposits += BigInt(amountMinor);
    else withdrawals -= BigInt(amountMinor);
  }
  return { deposits, withdrawals };
}

/** The §10 whitelist in minor units; `BankAmountRangeError` when a figure is past ±MAX (§7). */
export async function bankStatementSummary(
  repo: BankStatementScope,
  company: string,
  id: string,
): Promise<BankStatementSummary> {
  const statement = await requiredStatement(repo, company, id);
  const scope = await matchScope(repo, company, statement);
  const sums = reconcileFigures(
    statement.closingMinor,
    await repo.reconciliationSums(company, scope),
  );
  if (sums === null) throw new BankAmountRangeError();
  const totals = await lineTotals(repo, company, id, statement.lineCount);
  return {
    status: statement.status,
    counts: await lineCounts(repo, company, statement),
    figures: {
      opening: BigInt(statement.openingMinor),
      closing: BigInt(statement.closingMinor),
      ...totals,
      bEnd: sums.bEnd,
      tOut: sums.tOut,
      tAhead: sums.tAhead,
      difference: sums.difference,
    },
  };
}
