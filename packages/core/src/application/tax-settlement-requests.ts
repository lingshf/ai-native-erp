import { checkedCode, checkedJournalId } from "@erp/core/domain";
import { taxShapeError } from "./tax-settlement-errors.ts";

// TAX-03: the requests of the tax settlement service and their shape checks (HTTP checks them first).

export interface TaxSettingsRequest {
  readonly company: string;
  readonly settlementAccount: string;
  readonly paymentAccount: string;
}
export interface TaxStatementRequest {
  readonly company: string;
  readonly taxPeriod: string;
  readonly accountingDate: string;
}
export interface TaxPaymentRequest {
  readonly company: string;
  readonly accountingDate: string;
  readonly amountMinor: number;
}
export interface TaxCancelRequest {
  readonly company: string;
  readonly eventId: string;
  readonly accountingDate: string;
}
/** A confirm repeats its preview request with the preview fingerprint and a receipt key. */
export type TaxConfirm<R> = R & { readonly fingerprint: string; readonly idempotencyKey: string };

const taxPeriodPattern = /^\d{4}-(?:0[1-9]|1[0-2])$/u;
const accountPattern = /^[1-9]\d{3}$/u;
const fingerprintPattern = /^[0-9a-f]{64}$/u;
export const taxEventIdPattern = /^T[SPC]-\d{6}$/u;

function checkedDay(value: string, path: string): void {
  const valid =
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/u.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
  if (!valid) taxShapeError(path);
}
function checkedPattern(value: string, pattern: RegExp, path: string): void {
  if (typeof value !== "string" || !pattern.test(value)) taxShapeError(path);
}

export function checkedSettingsRequest(request: TaxSettingsRequest): void {
  checkedCode(request.company);
  checkedPattern(request.settlementAccount, accountPattern, "settlementAccount");
  checkedPattern(request.paymentAccount, accountPattern, "paymentAccount");
}
export function checkedStatementRequest(request: TaxStatementRequest): void {
  checkedCode(request.company);
  checkedPattern(request.taxPeriod, taxPeriodPattern, "taxPeriod");
  checkedDay(request.accountingDate, "accountingDate");
}
export function checkedPaymentRequest(request: TaxPaymentRequest): void {
  checkedCode(request.company);
  checkedDay(request.accountingDate, "accountingDate");
  if (!Number.isSafeInteger(request.amountMinor) || request.amountMinor <= 0)
    taxShapeError("amountMinor");
}
export function checkedCancelRequest(request: TaxCancelRequest): void {
  checkedCode(request.company);
  checkedPattern(request.eventId, taxEventIdPattern, "eventId");
  checkedDay(request.accountingDate, "accountingDate");
}
export function checkedConfirm(request: TaxConfirm<unknown>): void {
  checkedPattern(request.fingerprint, fingerprintPattern, "fingerprint");
  checkedJournalId(request.idempotencyKey);
}
