import {
  type Company,
  type JournalDraft,
  type JournalInputLine,
  type TaxSettlementLine,
  formatMinor,
  journalError,
} from "@erp/core/domain";
import type { JournalPreview, JournalService } from "./journals.ts";
import type { MasterDataRepository } from "./master-data.ts";

// TAX-03 (tax design §5): the TAX journals of statements, payments and cancels.

export type TaxJournalLine = Pick<
  TaxSettlementLine,
  "account" | "dimensions" | "debitMinor" | "creditMinor"
>;

export interface TaxJournalInput {
  readonly draftId: string;
  readonly eventId: string;
  readonly accountingDate: string;
  readonly taxDate: string;
  readonly memo: string;
  readonly lines: readonly TaxJournalLine[];
  /** The journal a cancel reverses; null for a new journal or the cancel of a zero statement. */
  readonly reverses: string | null;
  readonly cancel: boolean;
}

/** The last day of `taxPeriod` (`YYYY-MM`). */
export function taxPeriodEnd(taxPeriod: string): string {
  const [year, month] = taxPeriod.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

const amount = (minor: number, scale: number) => (minor === 0 ? "" : formatMinor(minor, scale));

function inputLine(line: TaxJournalLine, scale: number): JournalInputLine {
  return {
    account: line.account,
    debit: amount(line.debitMinor, scale),
    credit: amount(line.creditMinor, scale),
    dimensions: line.dimensions,
    suspense: null,
  };
}

function taxJournalDraft(input: TaxJournalInput, scale: number): JournalDraft {
  return {
    id: input.draftId,
    revision: 0,
    sourceRef: `TAX:${input.eventId}`,
    date: input.accountingDate,
    documentDate: input.accountingDate,
    taxDate: input.taxDate,
    memo: input.memo,
    kind: "normal",
    operation: input.cancel ? "reverse" : "journal",
    originalId: input.reverses,
    headerDimensions: {},
    lines: input.lines.map((line) => inputLine(line, scale)),
  };
}

/** R6, R13: a zero statement and its cancel post nothing, but the date rule still holds. */
async function emptyTaxJournal(
  repo: MasterDataRepository,
  company: Company,
  draft: JournalDraft,
): Promise<JournalPreview> {
  const period = await repo.period(company.code, draft.date.slice(0, 7));
  if (period?.status !== "open" || !period.modules.includes("tax")) journalError("date", "period");
  return {
    fingerprint: "",
    plan: {
      version: 1,
      company: company.code,
      currency: company.currency,
      scale: company.scale,
      draftId: draft.id,
      draftRevision: 0,
      sourceRef: draft.sourceRef,
      date: draft.date,
      documentDate: draft.date,
      taxDate: draft.taxDate ?? draft.date,
      module: "TAX",
      memo: draft.memo,
      operation: draft.operation,
      originalId: null,
      journals: [],
    },
  };
}

/** The journal plan through the TAX adapter, or an empty plan when nothing is posted. */
export function planTaxJournal(
  journals: JournalService,
  repo: MasterDataRepository,
  company: Company,
  input: TaxJournalInput,
): Promise<JournalPreview> {
  const draft = taxJournalDraft(input, company.scale);
  const posts = input.cancel ? input.reverses !== null : input.lines.length > 0;
  if (!posts) return emptyTaxJournal(repo, company, draft);
  return journals.adapter("TAX").plan(repo, company.code, draft, []);
}
