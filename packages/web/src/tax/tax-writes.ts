import type { ContractSchema } from "@erp/core/contracts/master-data";
import {
  taxCancelPreviewSchema,
  taxConfirmResultSchema,
  taxPaymentPreviewSchema,
  taxSettlementSettingsSchema,
  taxStatementPreviewSchema,
} from "@erp/core/contracts/tax-settlement";
import { masterRequest } from "../master-data-client.ts";
import { base } from "./tax-api.ts";

// TAX-04: the TAX-03 writes. Only the panels that write load this module.

const post = <T>(path: string, schema: ContractSchema<T>, body: object, signal?: AbortSignal) =>
  masterRequest(`${base}${path}`, schema, { method: "POST", body, signal });
export const saveSettings = (body: {
  company: string;
  settlementAccount: string;
  paymentAccount: string;
}) => post("settings", taxSettlementSettingsSchema, body);

/** A confirm ready to send. Its idempotency key is fixed, so sending it again records nothing new. */
export type Confirmation = { path: string; body: object };
const confirmation = (prefix: string, body: object): Confirmation => ({
  path: `${prefix}confirm`,
  body: { ...body, idempotencyKey: crypto.randomUUID() },
});
export const sendConfirmation = ({ path, body }: Confirmation) =>
  post(path, taxConfirmResultSchema, body);
export type ConfirmResult = Awaited<ReturnType<typeof sendConfirmation>>;

export type StatementInput = { company: string; taxPeriod: string; accountingDate: string };
export const previewStatement = (body: StatementInput) =>
  post("preview", taxStatementPreviewSchema, body);
export const confirmStatement = (body: StatementInput & { fingerprint: string }) =>
  sendConfirmation(confirmation("", body));

/** Payment and cancel preview, then hand back the confirm: the user has nothing to review between. */
async function prepared<P extends { fingerprint: string }>(
  prefix: string,
  schema: ContractSchema<P>,
  body: object,
  signal: AbortSignal,
) {
  const { fingerprint } = await post(`${prefix}preview`, schema, body, signal);
  return confirmation(prefix, { ...body, fingerprint });
}
export const preparePayment = (
  body: { company: string; accountingDate: string; amountMinor: number },
  signal: AbortSignal,
) => prepared("payments/", taxPaymentPreviewSchema, body, signal);
export const prepareCancel = (
  eventId: string,
  body: { company: string; accountingDate: string },
  signal: AbortSignal,
) =>
  prepared(`events/${encodeURIComponent(eventId)}/cancel/`, taxCancelPreviewSchema, body, signal);
