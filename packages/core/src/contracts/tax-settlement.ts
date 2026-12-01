import { z } from "zod";
import { dimensionMapSchema } from "./dimensions.ts";
import { accountCodeSchema, companyCodeSchema } from "./master-data.ts";
import { tradeContractParts } from "./trade-documents.ts";

const { day, minor, fingerprint } = tradeContractParts;

// TAX-03 (tax design §4, §6): monthly tax settlement, payment, cancel and reconciliation.
const signed = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
const sequence = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const taxPeriod = z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/u);
export const taxEventIdSchema = z.string().regex(/^T[SPC]-\d{6}$/u);
/** The sequence the previous page of events stopped before. */
const eventCursor = z.string().regex(/^[1-9]\d{0,15}$/u);
const confirmation = { fingerprint, idempotencyKey: z.uuidv4() };

export const taxCompanyQuerySchema = z.strictObject({ company: companyCodeSchema });
export const taxEventsQuerySchema = taxCompanyQuerySchema.extend({
  cursor: eventCursor.optional(),
});
export const taxSettingsCommandSchema = taxCompanyQuerySchema.extend({
  settlementAccount: accountCodeSchema,
  paymentAccount: accountCodeSchema,
});
export const taxStatementCommandSchema = taxCompanyQuerySchema.extend({
  taxPeriod,
  accountingDate: day,
});
export const taxPaymentCommandSchema = taxCompanyQuerySchema.extend({
  accountingDate: day,
  amountMinor: minor.min(1),
});
/** The event to cancel is the `{id}` path parameter. */
export const taxCancelCommandSchema = taxCompanyQuerySchema.extend({ accountingDate: day });
export const taxStatementConfirmSchema = taxStatementCommandSchema.extend(confirmation);
export const taxPaymentConfirmSchema = taxPaymentCommandSchema.extend(confirmation);
export const taxCancelConfirmSchema = taxCancelCommandSchema.extend(confirmation);

export const taxSettlementSettingsSchema = z.strictObject({
  revision: sequence,
  boundarySequence: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  settlementAccount: accountCodeSchema,
  paymentAccount: accountCodeSchema,
  recordedAt: z.iso.datetime(),
});
export const taxSettingsResponseSchema = z.strictObject({
  settings: taxSettlementSettingsSchema.nullable(),
});
export const taxEventSchema = z.strictObject({
  sequence,
  eventId: taxEventIdSchema,
  kind: z.enum(["statement", "payment", "cancel"]),
  cancels: taxEventIdSchema.nullable(),
  taxPeriod: taxPeriod.nullable(),
  accountingDate: day,
  amountMinor: signed,
  settlementAccount: accountCodeSchema,
  journalId: z.string().length(36).nullable(),
  settingsRevision: sequence,
  recordedAt: z.iso.datetime(),
  cancelledBy: taxEventIdSchema.nullable(),
});
export const taxPositionSchema = z.strictObject({
  payableMinor: minor,
  credits: z.array(z.strictObject({ sequence, taxPeriod, remainingMinor: minor })),
  lastEvent: taxEventSchema.nullable(),
});
const journalLine = z.strictObject({
  lineNo: sequence.optional(),
  account: accountCodeSchema,
  dimensions: dimensionMapSchema,
  debitMinor: minor,
  creditMinor: minor,
});
export const taxStatementPreviewSchema = z.strictObject({
  status: z.enum(["ready", "unchanged"]),
  taxPeriod,
  accountingDate: day,
  taxDate: day,
  groups: z.array(
    z.strictObject({
      groupNo: sequence,
      account: accountCodeSchema,
      dimensions: dimensionMapSchema,
      netMinor: signed,
      journalLineNo: sequence.nullable(),
      detailCount: sequence,
    }),
  ),
  lines: z.array(journalLine),
  inputMinor: signed,
  outputMinor: signed,
  amountMinor: signed,
  creditOffsetMinor: minor,
  payableAfterMinor: minor,
  earlierPeriods: z.array(taxPeriod),
  legacy: z.strictObject({ count: z.number().int().min(0), netMinor: signed }),
  fingerprint,
});
export const taxPaymentPreviewSchema = z.strictObject({
  status: z.literal("ready"),
  accountingDate: day,
  amountMinor: minor,
  lines: z.array(journalLine),
  payableMinor: minor,
  fingerprint,
});
export const taxCancelPreviewSchema = z.strictObject({
  status: z.literal("ready"),
  accountingDate: day,
  taxDate: day,
  target: taxEventSchema,
  fingerprint,
});
export const taxConfirmResultSchema = z.strictObject({
  status: z.enum(["recorded", "unchanged"]),
  event: taxEventSchema.nullable(),
});
export const taxEventPageSchema = z.strictObject({
  items: z.array(taxEventSchema).max(100),
  nextCursor: eventCursor.nullable(),
});
const balances = { account: accountCodeSchema, glMinor: signed, otherMinor: signed };
export const taxReconciliationSchema = z.strictObject({
  taxAccounts: z.array(z.strictObject({ ...balances, unclaimedMinor: signed })),
  settlementAccounts: z.array(
    z.strictObject({ ...balances, statementsMinor: signed, paymentsMinor: signed }),
  ),
  accounts: z.array(z.strictObject({ account: accountCodeSchema, differenceMinor: signed })),
  positionDifferenceMinor: signed,
  positionHolds: z.boolean(),
  balanced: z.boolean(),
});
export type TaxStatementPreviewDto = z.infer<typeof taxStatementPreviewSchema>;
export type TaxEventDto = z.infer<typeof taxEventSchema>;
