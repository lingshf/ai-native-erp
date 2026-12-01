// FX-07 (fx design §7.2, §7.3): the journal drafts of a run and of its cancel; both post under
// module FX through the trade period (posting-adapters.ts).
import {
  type JournalDraft,
  type RevaluationJournal,
  type RevaluationObjectDelta,
  type UnrealizedAccounts,
  formatMinor,
  packRevaluationJournals,
} from "@erp/core/domain";
import { fxValue } from "./trade-fx-lines.ts";

const amount = (minor: bigint, scale: number) =>
  minor === 0n ? "" : formatMinor(Number(minor), scale);

export interface DraftHeader {
  readonly id: string;
  readonly sourceRef: string;
  readonly date: string;
  readonly memo: string;
}

function fxDraft(
  header: DraftHeader,
  originalId: string | null,
  lines: JournalDraft["lines"],
): JournalDraft {
  const { id, sourceRef, date, memo } = header;
  return {
    ...{ id, revision: 0, sourceRef, date, documentDate: date, taxDate: date, memo },
    kind: "normal",
    operation: originalId ? "reverse" : "journal",
    originalId,
    headerDimensions: {},
    lines,
  };
}

/** §7.2: the run's journals, at most 500 lines each including counter lines (D772). */
export function revaluationDrafts(
  deltas: readonly RevaluationObjectDelta[],
  accounts: UnrealizedAccounts,
  scale: number,
  header: (index: number) => DraftHeader,
): JournalDraft[] {
  const { journals } = fxValue(packRevaluationJournals(deltas, accounts));
  return journals.map((journal: RevaluationJournal, index) =>
    fxDraft(
      header(index),
      null,
      journal.lines.map((line) => ({
        account: line.account,
        debit: amount(line.debitMinor, scale),
        credit: amount(line.creditMinor, scale),
        dimensions: JSON.parse(line.dimensionKey),
        suspense: null,
      })),
    ),
  );
}

/** §7.3: a cancel reverses each journal of the run as posted, not by the current settings. */
export const reversalDrafts = (
  journalIds: readonly string[],
  header: (index: number) => DraftHeader,
): JournalDraft[] => journalIds.map((journalId, index) => fxDraft(header(index), journalId, []));
