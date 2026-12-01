import { journalError } from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import type { TaxEventKind, TaxEventView, TaxStoredEvent } from "./tax-settlement-repository.ts";
import type {
  TaxCancelRequest,
  TaxConfirm,
  TaxPaymentRequest,
  TaxStatementRequest,
} from "./tax-settlement-requests.ts";

// TAX-03 (tax design §4 R8): idempotent confirms. A receipt key replays only the request it
// recorded, checked against the immutable event row, and returns the original response.

export interface TaxConfirmResult {
  readonly status: "recorded" | "unchanged";
  readonly event: TaxEventView | null;
}

interface TaxRecordedRequest {
  readonly company: string;
  readonly accountingDate: string;
}

/** How a kind of event records its request; the event row keeps every request field. */
export interface TaxReplay<R extends TaxRecordedRequest> {
  readonly name: TaxEventKind;
  readonly records: (event: TaxStoredEvent, request: R) => boolean;
}

export const recordsStatement = (event: TaxStoredEvent, request: TaxStatementRequest) =>
  event.taxPeriod === request.taxPeriod;
export const recordsPayment = (event: TaxStoredEvent, request: TaxPaymentRequest) =>
  event.amountMinor === request.amountMinor;
export const recordsCancel = (event: TaxStoredEvent, request: TaxCancelRequest) =>
  event.cancels === request.eventId;

/** The event as its confirm returned it: a new event is not cancelled yet. */
const asRecorded = (event: TaxStoredEvent): TaxEventView => ({ ...event, cancelledBy: null });

export async function recordedEvent(
  repo: MasterDataRepository,
  company: string,
  eventId: string,
): Promise<TaxEventView> {
  const event = await repo.taxEvent(company, eventId);
  if (!event) throw new Error(`tax event ${eventId} is missing`);
  return asRecorded(event);
}

/** A repeated key with the same request returns the original event; anything else is rejected. */
export async function replayedConfirm<R extends TaxRecordedRequest>(
  repo: MasterDataRepository,
  replay: TaxReplay<R>,
  request: TaxConfirm<R>,
): Promise<TaxConfirmResult | null> {
  const receipt = await repo.journalReceipt(request.company, request.idempotencyKey);
  if (!receipt) return null;
  const sourcePrefix = "TAX:";
  const ownReceipt =
    receipt.module === "TAX" &&
    receipt.sourceRef.startsWith(sourcePrefix) &&
    receipt.fingerprint === request.fingerprint;
  const eventId = receipt.sourceRef.slice(sourcePrefix.length);
  const event = ownReceipt ? await repo.taxEvent(request.company, eventId) : null;
  if (
    !event ||
    event.kind !== replay.name ||
    event.accountingDate !== request.accountingDate ||
    !replay.records(event, request)
  )
    journalError("idempotencyKey", "source", true);
  return { status: "recorded", event: asRecorded(event) };
}
