import type { BankAdjustmentRequest } from "@erp/core/contracts/bank-closing";
import { adjustmentMemo } from "./bank-adjustment-rules.ts";
import type { BankMatchScope } from "./bank-match-repository.ts";
import type { MatchCandidate } from "./bank-matching.ts";
import {
  type BankPostingContext,
  bankJournalIds,
  bankPreviewFingerprint,
  bankSourceRef,
  entryDraft,
  planBankDraft,
} from "./bank-posting.ts";
import type { BankStatementLineRow } from "./bank-statement-repository.ts";
import type { JournalPreview } from "./journals.ts";

// FG26-C §6: an adjustment that passed every rule, planned as its BANK entry.

export interface PlannedAdjustment {
  readonly key: string;
  readonly preview: JournalPreview;
  readonly fingerprint: string;
  readonly date: string;
  readonly dayGap: number;
  readonly voucher: MatchCandidate | null;
}
/** The request's facts in a fixed order, so equal requests hash equally whatever their JSON. */
export const requestFacts = (request: BankAdjustmentRequest) => [
  request.statementId,
  request.lineNo,
  request.kind,
  request.counterAccount,
  request.voucher?.entryId ?? null,
  request.voucher?.journalLineNo ?? null,
  request.date ?? null,
  request.confirmCrossPeriod === true,
];

export interface Settled {
  readonly line: BankStatementLineRow;
  readonly scope: BankMatchScope;
  readonly counter: string;
  readonly date: string;
  readonly dayGap: number;
  /** Positive when the bank's balance rises: Dr bank, Cr counter; negative the other way round. */
  readonly signedMinor: number;
  readonly voucher: MatchCandidate | null;
}

/** D1194: the line's next ordinal names the entry; the plan's ids all derive from the request. */
export async function planAdjustment(
  ctx: BankPostingContext,
  company: string,
  request: BankAdjustmentRequest,
  settled: Settled,
): Promise<PlannedAdjustment> {
  const { line, scope, counter, signedMinor } = settled;
  const count = await ctx.repo.bankLineAdjustmentCount(company, scope.statementId, line.lineNo);
  const ordinal = count + 1;
  const key = ctx.tools.hash([
    "bank-adjustment-v1",
    company,
    ...requestFacts(request),
    settled.date,
    ordinal,
  ]);
  const role = settled.voucher ? "corr" : "adj";
  const header = {
    id: bankJournalIds(ctx.tools.hash, company, key).journalId,
    sourceRef: bankSourceRef(scope.statementId, line.lineNo, role, ordinal),
    date: settled.date,
    memo: adjustmentMemo(line.reference || line.bankRef, line.description),
  };
  const [debit, credit] =
    signedMinor > 0 ? [scope.accountCode, counter] : [counter, scope.accountCode];
  const draft = entryDraft(header, { debit, credit, amountMinor: Math.abs(signedMinor) });
  const preview = await planBankDraft(ctx, company, draft);
  return {
    key,
    preview,
    fingerprint: bankPreviewFingerprint(ctx.tools.hash, key, preview.fingerprint),
    date: settled.date,
    dayGap: settled.dayGap,
    voucher: settled.voucher,
  };
}
