import { type AccountCategory, type TrialStage, formatMinor } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { readLedger } from "../reports.ts";
import type { AiInterpretRequest } from "./index.ts";

/** AI-25 (D1088 ③): the excerpt is the snapshot's first rows, never the whole month. */
export const LEDGER_EXCERPT_ROWS = 3;

/**
 * AI-25 `ledgerAccount` (D1088 ③): the only keys sent. Amounts are decimal strings in `currency`.
 * Never a source reference, memo, journal id, line number, dimension code or value, or the
 * company's name; `filtered` only says a dimension filter was on.
 */
export interface LedgerAccountContext {
  readonly scope: "ledgerAccount";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly account: {
    readonly code: string;
    readonly name: string;
    readonly category: AccountCategory;
  };
  readonly month: string;
  readonly stage: TrialStage;
  readonly currency: string;
  readonly opening: string;
  readonly debit: string;
  readonly credit: string;
  readonly closing: string;
  /** Every row of the snapshot, not only the excerpt's. */
  readonly total: number;
  readonly filtered: boolean;
  readonly excerpt: readonly LedgerExcerptRow[];
}
export interface LedgerExcerptRow {
  readonly date: string;
  readonly debit: string;
  readonly credit: string;
  readonly balance: string;
}
export interface LedgerAccountScope {
  readonly kind: "ledgerAccount";
  readonly account: string;
  readonly stage: TrialStage;
  readonly dimension?: string | undefined;
  /** "~" is the unassigned value, as in the ledger route's query. */
  readonly value?: string | undefined;
  readonly watermark: number;
  readonly accountRevision: number;
}

const snapshotNumber = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0;

/** Both snapshot numbers are required (no snapshot, no interpretation); codes are checked on read. */
export function acceptsLedgerAccount({ scope }: AiInterpretRequest): boolean {
  return (
    scope.kind === "ledgerAccount" &&
    snapshotNumber(scope.watermark) &&
    snapshotNumber(scope.accountRevision) &&
    (scope.dimension === undefined) === (scope.value === undefined)
  );
}

/** The ledger query for the request's snapshot; "~" is the unassigned value, as on the route. */
function snapshotQuery(scope: LedgerAccountScope) {
  const { stage, watermark, accountRevision, dimension, value } = scope;
  const filter =
    dimension === undefined ? {} : { dimension, value: value === "~" ? null : (value ?? null) };
  return { stage, watermark, accountRevision, limit: LEDGER_EXCERPT_ROWS, ...filter };
}

/**
 * One account's ledger at the page's own snapshot (D1088 ①②), on the interpretation's single read:
 * an older watermark still reads its own rows; a changed account revision or a watermark past the
 * latest is a CONFLICT before the AI is asked.
 */
export async function readLedgerAccountContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<LedgerAccountContext> {
  if (input.scope.kind !== "ledgerAccount") throw new TypeError("ledgerAccount scope expected");
  const { scope, company, month, teaching, language } = input;
  const query = snapshotQuery(scope);
  const { owner, accountRow, page } = await readLedger(repo, company, scope.account, month, query);
  const money = (minor: number) => formatMinor(minor, owner.scale);
  return {
    scope: "ledgerAccount",
    teaching,
    language,
    account: { code: accountRow.code, name: accountRow.name, category: accountRow.category },
    month,
    stage: page.stage,
    currency: owner.currency,
    opening: money(page.opening),
    debit: money(page.debit),
    credit: money(page.credit),
    closing: money(page.closing),
    total: page.total,
    filtered: "dimension" in query,
    excerpt: page.items.slice(0, LEDGER_EXCERPT_ROWS).map((line) => ({
      date: line.date,
      debit: money(line.debit),
      credit: money(line.credit),
      balance: money(line.balance),
    })),
  };
}

/** D1088: opening and closing first, then the totals and row count, then the excerpt's limit. */
export const ledgerAccountInstructions = [
  "Interpret one account's ledger for the month in `context`, in plain text only.",
  "Say the opening and closing balances first, then the debit and credit totals and `total`, the",
  "number of rows. Amounts are decimal strings in `context.currency`.",
  "Each balance is signed as opening + debits - credits whatever the account's category, so a",
  "negative balance is a credit balance: never flip the sign or the formula by category.",
  "`excerpt` is only the first rows of the month (at most 3): never infer a pattern for the whole",
  "month from it, and never say every, all or only about the rows. When `excerpt` is empty, say",
  "there are no rows and describe none. When `filtered` is true the figures cover one dimension",
  "filter of the account, not the whole account.",
].join(" ");

/** AI-25 (D1088): the registry entry; the excerpt rows count against the row limit. */
export const ledgerAccountScope = {
  accepts: acceptsLedgerAccount,
  read: readLedgerAccountContext,
  rows: (context: { readonly scope: string }) =>
    context.scope === "ledgerAccount" ? (context as LedgerAccountContext).excerpt.length : 0,
  maxRows: LEDGER_EXCERPT_ROWS,
};
