import { z } from "zod";
import {
  DEFERRAL_PERIOD,
  deferralKinds,
  deferralMethods,
  deferralPeriodStates,
} from "./deferral-schedule.ts";

// FG32-A §9 (D1197): the wire schema of the deferral schedule routes. Requests only fix the
// shape; the §2 field rules come back from the service as `invalid` issues beside each field,
// so an unpicked method reaches the service as null and is answered with `method`.

const text = z.string().max(200);
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);
const minor = z.number().int().nonnegative();

export const deferralScheduleRequestSchema = z.strictObject({
  kind: z.enum(deferralKinds).nullable(),
  method: z.enum(deferralMethods).nullable(),
  name: text,
  totalMinor: z.number(),
  startDate: z.string().max(20),
  endDate: z.string().max(20),
  balanceAccount: z.string().max(40),
  plAccount: z.string().max(40),
  sourceJournalId: z.string().max(40),
});
export const deferralScheduleConfirmSchema = deferralScheduleRequestSchema.extend({
  commandKey: z.uuidv4(),
  fingerprint,
});
export const deferralScheduleIdSchema = z.uuidv4();
export const deferralPeriodSchema = z.string().regex(DEFERRAL_PERIOD);
/** A cursor that does not decode is not an error: the list starts again at page 1 (§9). */
export const deferralSchedulesQuerySchema = z.strictObject({
  cursor: z.string().max(300).optional(),
});
export const deferralPeriodCommandSchema = z.strictObject({
  approve: z.boolean().optional(),
  commandKey: z.uuidv4().optional(),
  fingerprint: fingerprint.optional(),
});

// The responses the page reads (masterRequest checks each before use).
const quota = z.strictObject({
  netIncreaseMinor: z.number().int(),
  inheritedMinor: minor,
  quotaMinor: z.number().int(),
  usedMinor: minor,
  availableMinor: z.number().int(),
});
const comparison = z.strictObject({ monthly: z.array(minor), daily: z.array(minor) });
const periodAmount = { period: z.string(), days: minor, amountMinor: minor };
const issue = z.strictObject({ path: z.string(), code: z.string() });

export const deferralPreviewResultSchema = z.union([
  z.strictObject({
    status: z.literal("ok"),
    preview: z.strictObject({
      periods: z.array(z.strictObject(periodAmount)),
      comparison,
      source: quota,
      fingerprint,
    }),
  }),
  z.strictObject({
    status: z.literal("invalid"),
    issues: z.array(issue),
    source: quota.optional(),
  }),
]);
export const deferralCreatedSchema = z.strictObject({ scheduleId: z.string() });

const summaryShape = {
  id: z.string(),
  kind: z.enum(deferralKinds),
  method: z.enum(deferralMethods),
  name: z.string(),
  totalMinor: minor,
  startDate: z.string(),
  endDate: z.string(),
  periodCount: minor,
  postedMinor: minor,
  remainingMinor: minor,
  nextPeriod: z.string().nullable(),
  sourceStatus: z.enum(["valid", "reversed"]),
  createdAt: z.string(),
};
export const deferralSchedulePageSchema = z.strictObject({
  items: z.array(z.strictObject(summaryShape)),
  next: z.string().nullable(),
});
export const deferralScheduleDetailSchema = z.strictObject({
  ...summaryShape,
  balanceAccount: z.string(),
  plAccount: z.string(),
  sourceJournalId: z.string(),
  periods: z.array(
    z.strictObject({
      ...periodAmount,
      seq: minor,
      state: z.enum(deferralPeriodStates),
      entryId: z.string().nullable(),
      postCount: minor,
      reversalEntryIds: z.array(z.string()),
    }),
  ),
  comparison,
});
export const deferralEntryPreviewSchema = z.strictObject({
  status: z.literal("preview"),
  preview: z.strictObject({
    period: z.string(),
    date: z.string(),
    sourceRef: z.string(),
    amountMinor: minor,
    lines: z.array(
      z.strictObject({
        account: z.string(),
        name: z.string(),
        debitMinor: minor,
        creditMinor: minor,
      }),
    ),
    fingerprint,
  }),
});
export const deferralPeriodReceiptSchema = z.strictObject({
  scheduleId: z.string(),
  period: z.string(),
  attempt: minor,
  entryId: z.string(),
});
