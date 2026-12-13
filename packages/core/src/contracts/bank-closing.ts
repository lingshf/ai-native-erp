import { z } from "zod";
import { bankLineMatchSchema } from "./bank-matching.ts";

// FG26-C (D1177) §6, §7, §9: adjustments and 1-cent corrections posted through the BANK adapter,
// their reversal, and completing or reopening a statement's reconciliation.

export const bankAdjustmentKinds = ["fee", "interest", "other", "correction"] as const;
export type BankAdjustmentKind = (typeof bankAdjustmentKinds)[number];
export const BANK_REOPEN_REASON_MAX = 200;

const id = z.uuidv4();
const lineNo = z.number().int().min(1).max(2000);
const date = z.iso.date();
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);

export const bankAdjustmentIdSchema = id;
/** §6: `voucher` is the candidate journal line a `correction` corrects, and only then present. */
export const bankAdjustmentRequestSchema = z.strictObject({
  statementId: id,
  lineNo,
  kind: z.enum(bankAdjustmentKinds),
  counterAccount: z.string().min(1).max(40),
  voucher: z.strictObject({ entryId: id, journalLineNo: lineNo }).optional(),
  date: date.optional(),
  confirmCrossPeriod: z.boolean().optional(),
});
export const bankAdjustmentConfirmSchema = bankAdjustmentRequestSchema.extend({
  commandKey: z.uuidv4(),
  fingerprint,
  approve: z.boolean().optional(),
});
/** §6 reverse: a preview without `approve: true`; a confirm with it, its key and fingerprint. */
export const bankReversalRequestSchema = z.strictObject({
  date: date.optional(),
  approve: z.boolean().optional(),
  commandKey: z.uuidv4().optional(),
  fingerprint: fingerprint.optional(),
});
/** Complete takes no fields; the body is still JSON, as for every command. */
export const bankCompleteSchema = z.strictObject({});
export const bankReopenSchema = z.strictObject({
  reason: z.string().trim().min(1).max(BANK_REOPEN_REASON_MAX),
});

// The responses the page reads.
const postingLine = z.strictObject({
  account: z.string(),
  name: z.string(),
  debit: z.string(),
  credit: z.string(),
});
export const bankPostingPreviewSchema = z.strictObject({
  date: z.string(),
  dayGap: z.number(),
  sourceRef: z.string(),
  lines: z.array(postingLine),
  fingerprint,
});
export const bankAdjustmentReceiptSchema = z.strictObject({
  adjustmentId: id,
  entryId: id,
  match: bankLineMatchSchema,
});
export const bankReversalReceiptSchema = z.strictObject({
  adjustmentId: id,
  reversalEntryId: id,
});
export const bankCompletedSchema = z.strictObject({
  bEnd: z.string(),
  tOut: z.string(),
  tAhead: z.string(),
});
export const bankReopenedSchema = z.strictObject({ reopened: z.literal(true) });

export type BankAdjustmentRequest = z.infer<typeof bankAdjustmentRequestSchema>;
export type BankAdjustmentConfirm = z.infer<typeof bankAdjustmentConfirmSchema>;
export type BankReversalRequest = z.infer<typeof bankReversalRequestSchema>;
export type BankReopenRequest = z.infer<typeof bankReopenSchema>;
export type BankPostingPreview = z.infer<typeof bankPostingPreviewSchema>;
export type BankAdjustmentReceipt = z.infer<typeof bankAdjustmentReceiptSchema>;
export type BankReversalReceipt = z.infer<typeof bankReversalReceiptSchema>;
export type BankCompleted = z.infer<typeof bankCompletedSchema>;

/** §6: a rule the request breaks (400). */
export type BankPostingInvalidReason =
  | "counter_inactive"
  | "counter_manual"
  | "counter_control"
  | "counter_self"
  | "counter_kind"
  | "correction_amount"
  | "cross_period_unconfirmed"
  | "date_before_line"
  | "period_closed"
  | "approval_required";
/** §6: the request clashes with recorded work (409). */
export type BankPostingConflictReason =
  | "statement_voided"
  | "statement_completed"
  | "already_matched"
  | "not_candidate"
  | "reverse_required"
  | "already_reversed"
  | "stale"
  | "command_reused";
export type BankPostingRefusal =
  | { readonly status: "invalid"; readonly reason: BankPostingInvalidReason }
  | {
      readonly status: "conflict";
      readonly reason: BankPostingConflictReason;
      /** With `reverse_required`: the adjustments whose BANK entries must be reversed first. */
      readonly adjustments?: readonly string[];
    };
export type BankAdjustmentOutcome =
  | { readonly status: "preview"; readonly preview: BankPostingPreview }
  | { readonly status: "created" | "replayed"; readonly receipt: BankAdjustmentReceipt }
  | BankPostingRefusal;
export type BankReversalOutcome =
  | { readonly status: "preview"; readonly preview: BankPostingPreview }
  | { readonly status: "created" | "replayed"; readonly receipt: BankReversalReceipt }
  | BankPostingRefusal;

/** §7 a statement whose lines lost a match after it was completed. */
export interface BankInvalidStatement {
  readonly number: string;
  readonly lines: readonly number[];
}
/** §7 a line without a valid match; `reverseRequired` when its BANK entry still stands. */
export interface BankUnmatchedLine {
  readonly lineNo: number;
  readonly reverseRequired: boolean;
}
export type BankCompleteOutcome =
  | { readonly status: "completed"; readonly snapshot: BankCompleted }
  | {
      readonly status: "conflict";
      readonly reason: "statement_voided" | "statement_completed" | "previous_open";
    }
  | {
      readonly status: "conflict";
      readonly reason: "previous_invalid";
      readonly statements: readonly BankInvalidStatement[];
    }
  | {
      readonly status: "conflict";
      readonly reason: "unmatched_lines";
      readonly lines: readonly BankUnmatchedLine[];
    }
  | {
      readonly status: "conflict";
      readonly reason: "reconcile_difference";
      readonly difference: string;
    }
  | { readonly status: "unprocessable"; readonly reason: "amount_range" };
export type BankReopenOutcome =
  | { readonly status: "reopened" }
  | { readonly status: "conflict"; readonly reason: "reopen_not_latest" };
