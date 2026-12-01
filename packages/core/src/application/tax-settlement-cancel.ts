import { DomainError, type JournalReceipt } from "@erp/core/domain";
import {
  type TaxActionContext,
  type TaxActionPlan,
  earliestDate,
  planJournal,
} from "./tax-settlement-actions.ts";
import { TaxSettlementError } from "./tax-settlement-errors.ts";
import { taxPeriodEnd } from "./tax-settlement-journal.ts";
import { type TaxLedgerState, nextEventId, requiredSettings } from "./tax-settlement-position.ts";
import type { TaxEventView } from "./tax-settlement-repository.ts";
import type { TaxCancelRequest } from "./tax-settlement-requests.ts";

// TAX-03 (tax design §4 R13): what cancelling the latest effective event would record.

export interface TaxCancelView {
  readonly status: "ready";
  readonly accountingDate: string;
  readonly taxDate: string;
  readonly target: TaxEventView;
}

/** R13: only the latest effective event after the settings boundary can be cancelled. */
function cancelTarget(state: TaxLedgerState, eventId: string): TaxEventView {
  const target = state.events.find((event) => event.eventId === eventId);
  if (!target || target.kind === "cancel") throw new DomainError("NOT_FOUND");
  const latest = state.effective.at(-1);
  if (latest?.eventId !== target.eventId)
    throw new TaxSettlementError("TAX_POSITION_NOT_LATEST", {
      latestEventId: latest?.eventId ?? "",
    });
  if (target.sequence <= requiredSettings(state).boundarySequence)
    throw new TaxSettlementError("TAX_POSITION_SETTINGS_BOUNDARY");
  return target;
}

/** R13: reverse the latest event on or after its own accounting date; tax_date as the original. */
export async function planCancel(
  ctx: TaxActionContext,
  request: TaxCancelRequest,
): Promise<TaxActionPlan<TaxCancelView>> {
  const { repo, company, state } = ctx;
  const { accountingDate } = request;
  const target = cancelTarget(state, request.eventId);
  earliestDate(accountingDate, target.accountingDate);
  const taxDate =
    target.kind === "statement" ? taxPeriodEnd(target.taxPeriod ?? "") : target.accountingDate;
  const eventId = nextEventId(state, "cancel");
  const journal = await planJournal(ctx, {
    eventId,
    accountingDate,
    taxDate,
    memo: `Cancel ${target.eventId}`,
    lines: [],
    reverses: target.journalId,
    cancel: true,
  });
  const view: TaxCancelView = { status: "ready", accountingDate, taxDate, target };
  const insert = (receipt: JournalReceipt, recordedAt: string) =>
    repo.insertTaxCancel({
      company: company.code,
      eventId,
      accountingDate,
      settingsRevision: requiredSettings(state).revision,
      recordedAt,
      cancels: target.eventId,
      journalId: receipt.journalIds[0] ?? null,
    });
  return { eventId, view, payload: target, journal, insert };
}
