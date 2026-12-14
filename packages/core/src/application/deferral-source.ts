import type {
  DeferralIssue,
  DeferralKind,
  DeferralSourceQuota,
} from "@erp/core/contracts/deferral-schedule";
import type { JournalEntry } from "@erp/core/domain";
import type { DeferralScheduleScope, DeferralSourceUse } from "./deferral-schedule-repository.ts";

// FG32-A §4 / §4a (D1197): how much of a source journal a new schedule may still defer. The
// quota is the journal's net increase on the balance account, less what other journals of the
// same correction tree already claim; every schedule on this source shares what is left.

export interface DeferralSourceRequest {
  readonly kind: DeferralKind;
  readonly sourceJournalId: string;
  readonly balanceAccount: string;
  readonly totalMinor: number;
}
export type DeferralSourceCheck =
  | { readonly status: "ok"; readonly source: DeferralSourceQuota }
  | {
      readonly status: "invalid";
      readonly issue: DeferralIssue;
      readonly source?: DeferralSourceQuota;
    };

const issue = (code: DeferralIssue["code"]): DeferralSourceCheck => ({
  status: "invalid",
  issue: { path: "sourceJournalId", code },
});
const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** §4a: a journal some correction took as its original is reversed or replaced, for good. */
export async function deferralSourceReversed(
  repo: DeferralScheduleScope,
  company: string,
  journalId: string,
): Promise<boolean> {
  const chain = await repo.journalChain(company, journalId);
  return chain.some((correction) => correction.originalId === journalId);
}

/** The increase on the balance account, net of decreases; historical mirror lines never count. */
export function deferralNetIncrease(
  entry: JournalEntry,
  kind: DeferralKind,
  balanceAccount: string,
): number {
  const lines = entry.lines.filter(
    (line) => line.account === balanceAccount && line.role !== "historical",
  );
  const net = sum(lines.map((line) => line.debit - line.credit));
  return kind === "prepaid" ? net : -net;
}

/** What the other journals of the tree claim: totals while valid, posted amounts once not. */
const inheritedClaim = (uses: readonly DeferralSourceUse[]) =>
  sum(uses.map((use) => (use.sourceReversed ? use.postedMinor : use.totalMinor)));

async function sourceQuota(
  repo: DeferralScheduleScope,
  company: string,
  request: DeferralSourceRequest,
  netIncreaseMinor: number,
): Promise<DeferralSourceQuota> {
  const { sourceJournalId, balanceAccount } = request;
  const tree = await repo.journalCorrectionTree(company, sourceJournalId);
  const uses = await repo.deferralSourceUses(company, tree, balanceAccount);
  const own = uses.filter((use) => use.sourceJournalId === sourceJournalId);
  const others = uses.filter((use) => use.sourceJournalId !== sourceJournalId);
  const inheritedMinor = inheritedClaim(others);
  const quotaMinor = netIncreaseMinor - inheritedMinor;
  const usedMinor = sum(own.map((use) => use.totalMinor));
  const availableMinor = Math.max(0, quotaMinor - usedMinor);
  return { netIncreaseMinor, inheritedMinor, quotaMinor, usedMinor, availableMinor };
}

/** §4: the four source checks, in order; run again inside the confirming write. */
export async function checkDeferralSource(
  repo: DeferralScheduleScope,
  company: string,
  request: DeferralSourceRequest,
): Promise<DeferralSourceCheck> {
  const entry = await repo.journalEntry(company, request.sourceJournalId);
  if (!entry) return issue("source_missing");
  if (await deferralSourceReversed(repo, company, entry.id)) return issue("source_reversed");
  const net = deferralNetIncrease(entry, request.kind, request.balanceAccount);
  if (net <= 0) return issue("source_account");
  const source = await sourceQuota(repo, company, request, net);
  if (request.totalMinor > source.availableMinor)
    return {
      status: "invalid",
      issue: { path: "sourceJournalId", code: "source_exceeded" },
      source,
    };
  return { status: "ok", source };
}
