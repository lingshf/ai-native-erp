import { DomainError } from "@erp/core/domain";
import type { BankReversalOutcome, BankReversalRequest } from "@erp/core/contracts/bank-closing";
import { bankReversalRequestSchema } from "@erp/core/contracts/bank-closing";
import type { StoredBankAdjustment } from "./bank-adjustment-repository.ts";
import { reversalDate } from "./bank-adjustment-rules.ts";
import { closedReason } from "./bank-match-commands.ts";
import { dayGap } from "./bank-matching.ts";
import {
  type BankPostingContext,
  bankIdsTaken,
  bankJournalIds,
  bankPreviewFingerprint,
  planBankDraft,
  reversalDraft,
  reversalSourceRef,
  wirePreview,
} from "./bank-posting.ts";
import { requiredStatement } from "./bank-statement-shared.ts";
import { checkedShape } from "./costing-posting-command.ts";

// FG26-C §6: reversing an adjustment's BANK entry through the journal's own `reverse`. The entry's
// match stops being valid with it (view `bank_valid_matches`) and the line is open again.

/** With `approve: true` the request confirms, and must then carry its key and preview fingerprint. */
function confirmOf(request: BankReversalRequest) {
  if (request.approve !== true) return null;
  const { commandKey, fingerprint } = request;
  if (commandKey === undefined || fingerprint === undefined) throw new DomainError("INVALID_INPUT");
  return { commandKey, fingerprint };
}

async function planReversal(
  ctx: BankPostingContext,
  company: string,
  adjustment: StoredBankAdjustment,
  date: string,
) {
  const key = ctx.tools.hash(["bank-reversal-v1", company, adjustment.id, date]);
  const ids = bankJournalIds(ctx.tools.hash, company, key);
  const sourceRef = reversalSourceRef(adjustment.sourceRef);
  const header = { id: ids.journalId, sourceRef, date, memo: adjustment.sourceRef };
  const preview = await planBankDraft(ctx, company, reversalDraft(header, adjustment.entryId));
  return {
    ids,
    preview,
    fingerprint: bankPreviewFingerprint(ctx.tools.hash, key, preview.fingerprint),
  };
}

export async function reverseAdjustment(
  ctx: BankPostingContext,
  company: string,
  adjustmentId: string,
  request: BankReversalRequest,
): Promise<BankReversalOutcome> {
  checkedShape(bankReversalRequestSchema, request);
  const confirm = confirmOf(request);
  const adjustment = await ctx.repo.bankAdjustment(company, adjustmentId);
  if (adjustment === null) throw new DomainError("NOT_FOUND");
  const reason = closedReason(await requiredStatement(ctx.repo, company, adjustment.statementId));
  if (reason) return { status: "conflict", reason };
  const commandFingerprint =
    confirm &&
    ctx.tools.hash([
      "bank-reversal-command-v1",
      company,
      confirm.commandKey,
      adjustmentId,
      request.date ?? null,
    ]);
  if (adjustment.reversal) {
    if (adjustment.reversal.fingerprint !== commandFingerprint)
      return { status: "conflict", reason: "already_reversed" };
    const receipt = { adjustmentId, reversalEntryId: adjustment.reversal.entryId };
    return { status: "replayed", receipt };
  }
  const dated = await reversalDate(ctx.repo, company, adjustment.date, request.date);
  if ("reason" in dated) return { status: "invalid", reason: dated.reason };
  const planned = await planReversal(ctx, company, adjustment, dated.date);
  if (confirm === null || commandFingerprint === null) {
    const facts = {
      date: dated.date,
      dayGap: dayGap(dated.date, adjustment.date),
      fingerprint: planned.fingerprint,
    };
    return { status: "preview", preview: await wirePreview(ctx, company, planned.preview, facts) };
  }
  if (planned.fingerprint !== confirm.fingerprint) return { status: "conflict", reason: "stale" };
  const { journalId, receiptKey } = planned.ids;
  const sourceRef = planned.preview.plan.sourceRef;
  if (await bankIdsTaken(ctx, company, { journalId, receiptKey, sourceRef }))
    return { status: "conflict", reason: "stale" };
  await ctx.journals.commit(ctx.repo, planned.preview, receiptKey);
  await ctx.repo.insertBankAdjustmentReversal(company, adjustmentId, {
    entryId: journalId,
    fingerprint: commandFingerprint,
  });
  return { status: "created", receipt: { adjustmentId, reversalEntryId: journalId } };
}
