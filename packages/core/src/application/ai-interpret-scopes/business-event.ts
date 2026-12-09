import {
  checkedJournalId,
  formatMinor,
  type Account,
  type BusinessResult,
  type EventCommand,
  type PlannedJournal,
  type RuleMatch,
} from "@erp/core/domain";
import { readBusinessResult } from "../business-event-result.ts";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest } from "./index.ts";
import { JOURNAL_ENTRY_MAX_ACCOUNTS, summarizeAccounts } from "./journal-entry.ts";

type AccountFacts = Pick<Account, "code" | "name" | "category" | "normalSide">;
type Candidate = RuleMatch["candidates"][number];
/**
 * AI-26 `businessEvent` (D1092 §3): the only keys sent for this scope. The stored preview the page
 * shows, never re-matched; account facts are current master data. `journals` are the planned
 * entries; only `postedJournalCount` says what was actually posted. Never the source ref, memo,
 * service / party / rule codes, dimensions, receipt, queue error or reason, or any id.
 */
export interface BusinessEventContext {
  readonly scope: "businessEvent";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly operation: EventCommand["operation"];
  readonly status: BusinessResult["status"];
  readonly date: string;
  /** Only for `cash_service`. */
  readonly direction?: "receive" | "pay";
  readonly currency?: string;
  readonly amount?: string;
  readonly matches: readonly {
    readonly meaning: RuleMatch["meaning"];
    readonly ruleRevision: number;
    readonly account: AccountFacts;
    /** In stored order: object specificity, then party specificity, ascending. */
    readonly candidates: readonly Candidate[];
    /** The last candidate: not lower than any other on either dimension. */
    readonly chosen: Pick<Candidate, "objectScope" | "partyScope">;
  }[];
  readonly journals: readonly {
    readonly role: PlannedJournal["role"];
    /** By code ascending, at most 40; `omittedAccounts` counts the rest. */
    readonly accounts: readonly (AccountFacts & {
      readonly debit: string;
      readonly credit: string;
    })[];
    readonly omittedAccounts: number;
    readonly debit: string;
    readonly credit: string;
  }[];
  /** Only for `statistics`: the quantity as exact six-place decimal text. */
  readonly statistics?: { readonly quantity: string };
  /** Only for `clearing.match`. */
  readonly clearingLineCount?: number;
  readonly postedJournalCount: number;
  readonly hasGl: boolean;
}

export function acceptsBusinessEvent({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "businessEvent") return false;
  try {
    checkedJournalId(scope.eventId);
    return true;
  } catch {
    return false;
  }
}

/** Current facts of every account the matches and the listed plan lines name, by code. */
async function accountFacts(
  repo: MasterDataRepository,
  company: string,
  codes: readonly string[],
): Promise<(code: string) => AccountFacts> {
  const found = new Map(
    (await repo.accountsByCodes(company, [...new Set(codes)])).map((account) => [
      account.code,
      account,
    ]),
  );
  return (code) => {
    const { name, category, normalSide } = required(found.get(code) ?? null);
    return { code, name, category, normalSide };
  };
}

function operationFacts(event: EventCommand) {
  if (event.operation !== "cash_service") return {};
  const { direction, currency, amount } = event;
  return { direction, currency, amount };
}

function matchSummary(match: RuleMatch, account: (code: string) => AccountFacts) {
  const last = match.candidates[match.candidates.length - 1];
  return {
    meaning: match.meaning,
    ruleRevision: match.revision,
    account: account(match.account),
    candidates: match.candidates.map(({ objectScope, partyScope, count }) => ({
      objectScope,
      partyScope,
      count,
    })),
    chosen: { objectScope: last.objectScope, partyScope: last.partyScope },
  };
}

/** A planned journal's per-account totals (plan lines are journal lines), cut to the first 40. */
function journalTotals(journal: PlannedJournal) {
  const totals = summarizeAccounts(journal.lines);
  const listed = totals.slice(0, JOURNAL_ENTRY_MAX_ACCOUNTS);
  return { journal, listed, omitted: totals.length - listed.length };
}

function plannedJournal(
  { journal, listed, omitted }: ReturnType<typeof journalTotals>,
  account: (code: string) => AccountFacts,
  money: (minor: number) => string,
) {
  return {
    role: journal.role,
    accounts: listed.map((total) => ({
      ...account(total.code),
      debit: money(total.debit),
      credit: money(total.credit),
    })),
    omittedAccounts: omitted,
    debit: money(journal.debit),
    credit: money(journal.credit),
  };
}

/** The events detail's own read (an unknown or other-company id is its NOT_FOUND), plus accounts. */
export async function readBusinessEventContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<BusinessEventContext> {
  if (input.scope.kind !== "businessEvent") throw new TypeError("businessEvent scope expected");
  const result = await readBusinessResult(repo, input.company, input.scope.eventId);
  const { event, preview } = result;
  const { plan } = preview;
  const journals = plan.journals.map(journalTotals);
  const account = await accountFacts(repo, input.company, [
    ...preview.matches.map((match) => match.account),
    ...journals.flatMap(({ listed }) => listed.map((total) => total.code)),
  ]);
  const money = (minor: number) => formatMinor(minor, plan.scale);
  return {
    scope: "businessEvent",
    teaching: input.teaching,
    language: input.language,
    operation: event.operation,
    status: result.status,
    date: event.date,
    ...operationFacts(event),
    matches: preview.matches.map((match) => matchSummary(match, account)),
    journals: journals.map((totals) => plannedJournal(totals, account, money)),
    ...(preview.statistics && {
      statistics: { quantity: formatMinor(preview.statistics.quantity, preview.statistics.scale) },
    }),
    ...(event.operation === "clearing.match" && { clearingLineCount: preview.clearing.length }),
    postedJournalCount: result.journalIds.length,
    hasGl: result.journalIds.length > 0,
  };
}

/** What the model is told about this scope; ai-interpret-instructions.ts adds the shared rules. */
export const businessEventInstructions = [
  "Interpret the accounting business event in `context` for an accounting student, in plain text",
  "only. First name each match's chosen rule revision and account, then explain why that rule won",
  "from `chosen` and `candidates` (the winner is not less specific than any other candidate in",
  "both object and party scope; with one candidate it is simply the only match), then describe",
  "the entries. `journals` are the planned entries from the stored preview, not posted journals:",
  "whether anything was posted comes only from `postedJournalCount` and `hasGl`, and `status`",
  "tells whether the plan is pending, failed or withdrawn. Never say a reversal was posted unless",
  "`hasGl` is true. `statistics.quantity` is exact decimal text; a statistics event without",
  "journals records a quantity only. Do not guess the source document, memo, service, party or",
  "rule codes; they are not sent. Journal amounts are decimal strings in the company currency.",
].join(" ");

/** AI-26 (D1092): the registry entry; one event, cut internally to 40 accounts per journal. */
export const businessEventScope = {
  accepts: acceptsBusinessEvent,
  read: readBusinessEventContext,
  rows: () => 1,
  maxRows: 1,
};
