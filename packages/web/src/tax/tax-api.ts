import {
  type ContractSchema,
  taxCancelPreviewSchema,
  taxConfirmResultSchema,
  taxEventPageSchema,
  taxPaymentPreviewSchema,
  taxPositionSchema,
  taxReconciliationSchema,
  taxSettingsResponseSchema,
  taxSettlementSettingsSchema,
  taxStatementPreviewSchema,
} from "@erp/core/contracts";
import { MasterDataFailure, masterRequest } from "../master-data-client.ts";
import type { TaxKey } from "../ui/tax-labels.ts";

// TAX-04: the TAX-03 endpoints the page calls, their cache keys, and how a rejection reads.
const base = "/api/v1/tax-settlements/";
const companyQuery = (company: string, cursor = "") =>
  new URLSearchParams({ company, ...(cursor && { cursor }) });

/** Every read of one company sits under this key, so a write refreshes them all at once. */
export const taxKey = (company: string, ...rest: string[]) => ["tax", company, ...rest];

const read = <T>(path: string, schema: ContractSchema<T>, company: string, signal: AbortSignal) =>
  masterRequest(`${base}${path}?${companyQuery(company)}`, schema, { signal });
export const readSettings = (company: string, signal: AbortSignal) =>
  read("settings", taxSettingsResponseSchema, company, signal);
export const readPosition = (company: string, signal: AbortSignal) =>
  read("position", taxPositionSchema, company, signal);
export const readReconciliation = (company: string, signal: AbortSignal) =>
  read("reconciliation", taxReconciliationSchema, company, signal);
export const readEvents = (company: string, cursor: string, signal: AbortSignal) =>
  masterRequest(`${base}events?${companyQuery(company, cursor)}`, taxEventPageSchema, { signal });
export type TaxPosition = Awaited<ReturnType<typeof readPosition>>;
export type TaxReconciliation = Awaited<ReturnType<typeof readReconciliation>>;

const post = <T>(path: string, schema: ContractSchema<T>, body: object) =>
  masterRequest(`${base}${path}`, schema, { method: "POST", body });
export const saveSettings = (body: {
  company: string;
  settlementAccount: string;
  paymentAccount: string;
}) => post("settings", taxSettlementSettingsSchema, body);

/** Each confirm carries a new idempotency key; [Retry] after a failure previews again. */
const confirm = (prefix: string, body: object) =>
  post(`${prefix}confirm`, taxConfirmResultSchema, {
    ...body,
    idempotencyKey: crypto.randomUUID(),
  });

export type StatementInput = { company: string; taxPeriod: string; accountingDate: string };
export const previewStatement = (body: StatementInput) =>
  post("preview", taxStatementPreviewSchema, body);
export const confirmStatement = (body: StatementInput & { fingerprint: string }) =>
  confirm("", body);

/** Payment and cancel preview and confirm in one step: the user has nothing to review between. */
async function previewThenConfirm<P extends { fingerprint: string }>(
  prefix: string,
  schema: ContractSchema<P>,
  body: object,
) {
  const { fingerprint } = await post(`${prefix}preview`, schema, body);
  return confirm(prefix, { ...body, fingerprint });
}
export const pay = (body: { company: string; accountingDate: string; amountMinor: number }) =>
  previewThenConfirm("payments/", taxPaymentPreviewSchema, body);
export const cancelEvent = (eventId: string, body: { company: string; accountingDate: string }) =>
  previewThenConfirm(`events/${encodeURIComponent(eventId)}/cancel/`, taxCancelPreviewSchema, body);

/** The rejection reasons this page explains with their own sentence (tax design §4). */
const reasonKeys: Readonly<Record<string, TaxKey>> = {
  TAX_SETTLEMENT_ACCOUNT_MISSING: "tax.error.accountMissing",
  TAX_SETTLEMENT_ACCOUNT_INVALID: "tax.error.accountInvalid",
  TAX_SETTLEMENT_SETTINGS_LOCKED: "tax.error.settingsLocked",
  TAX_SETTLEMENT_DATE: "tax.error.date",
  TAX_SETTLEMENT_TOO_LARGE: "tax.error.tooLarge",
  TAX_SETTLEMENT_STALE: "tax.error.stale",
  TAX_PAYMENT_EXCEEDS: "tax.error.paymentExceeds",
  TAX_POSITION_NOT_LATEST: "tax.cancel.notLatest",
  TAX_POSITION_SETTINGS_BOUNDARY: "tax.cancel.settingsBoundary",
};

export type Rule = { key: TaxKey; params: Readonly<Record<string, string | number | boolean>> };
/** A rule rejection with its sentence and values, or null for anything [Retry] may fix. */
export function ruleOf(error: unknown): Rule | null {
  if (!(error instanceof MasterDataFailure) || !error.detail) return null;
  const { reason, ...params } = error.detail.params;
  const key = reasonKeys[String(reason)];
  return key ? { key, params } : null;
}
