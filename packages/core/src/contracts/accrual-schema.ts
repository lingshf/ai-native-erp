import { z } from "zod";
import { accrualKinds } from "./accrual.ts";

// FG32-B §7 (D1208, D1209): the wire schema of the accrual routes. Requests only fix the shape;
// the §2 field rules come back from the service as `invalid` issues beside each field, so an
// unpicked kind reaches the service as null and is answered with `kind`.

const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);
const minor = z.number().int().nonnegative();

export const accrualRequestSchema = z.strictObject({
  kind: z.enum(accrualKinds).nullable(),
  name: z.string().max(200),
  basis: z.string().max(400),
  amountMinor: z.number(),
  period: z.string().max(20),
  balanceAccount: z.string().max(40),
  plAccount: z.string().max(40),
});
export const accrualConfirmSchema = accrualRequestSchema.extend({
  commandKey: z.uuidv4(),
  fingerprint,
});
export const accrualIdSchema = z.uuidv4();
/** A cursor that does not decode is not an error: the list starts again at page 1 (§9). */
export const accrualsQuerySchema = z.strictObject({ cursor: z.string().max(300).optional() });
/** §7 D1209 ④: a reversal or void preview has nothing to edit. */
export const accrualSettlePreviewSchema = z.strictObject({});
export const accrualSettleCommandSchema = z.strictObject({ commandKey: z.uuidv4(), fingerprint });

// The responses the page reads (masterRequest checks each before use).
const status = z.enum(["pending", "reversed", "voided"]);
const outcome = z.enum(["reversed", "voided"]);
const entryLine = z.strictObject({
  account: z.string(),
  name: z.string(),
  debitMinor: minor,
  creditMinor: minor,
});
const entryShape = { date: z.string(), lines: z.array(entryLine) };
const entry = z.strictObject(entryShape);
const issue = z.strictObject({ path: z.string(), code: z.string() });

export const accrualPreviewResultSchema = z.union([
  z.strictObject({
    status: z.literal("ok"),
    preview: z.strictObject({
      path: z.enum(["paired", "pending"]),
      accrualDate: z.string(),
      reversalDate: z.string(),
      accrual: entry,
      reversal: entry.nullable(),
      fingerprint,
    }),
  }),
  z.strictObject({ status: z.literal("invalid"), issues: z.array(issue) }),
]);
export const accrualCreatedSchema = z.strictObject({ accrualId: z.string() });

const summaryShape = {
  id: z.string(),
  kind: z.enum(accrualKinds),
  name: z.string(),
  amountMinor: minor,
  period: z.string(),
  accrualDate: z.string(),
  reversalDate: z.string(),
  status,
  createdAt: z.string(),
};
export const accrualPageSchema = z.strictObject({
  items: z.array(z.strictObject(summaryShape)),
  next: z.string().nullable(),
  pendingCount: minor,
});
export const accrualDetailSchema = z.strictObject({
  ...summaryShape,
  basis: z.string(),
  balanceAccount: z.string(),
  plAccount: z.string(),
  accrualEntryId: z.string(),
  settlement: z
    .strictObject({ outcome, entryId: z.string(), date: z.string(), originalId: z.string() })
    .nullable(),
});
export const accrualSettlePreviewResultSchema = z.strictObject({
  ...entryShape,
  outcome,
  fingerprint,
});
export const accrualSettleReceiptSchema = z.strictObject({
  accrualId: z.string(),
  outcome,
  entryId: z.string(),
  date: z.string(),
});
