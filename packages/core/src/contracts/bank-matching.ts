import { z } from "zod";

// FG26-B (D1177) §5, §7, §9: matching statement lines to journal lines, and the read-only
// reconciliation view (outstanding items and lines still to book).

export const BANK_OUTSTANDING_PAGE_SIZE = 100;
/** Automatic match pairs within this many days; a manual match beyond it needs `confirmCrossPeriod`. */
export const BANK_MATCH_WINDOW_DAYS = 3;
/** Manual-match candidates are listed nearest date first, this many a page. */
export const BANK_CANDIDATES_LIMIT = 100;
export const bankMatchRules = [
  "reference",
  "amountDate",
  "manual",
  "adjustment",
  "correction",
] as const;
export type BankMatchRule = (typeof bankMatchRules)[number];
/**
 * A line's match state (§11): matched; `pending` would pair on the next automatic match; the
 * three §5 kinds of unmatched; or `invalidated` (its match lost validity, §5).
 */
export const bankLineStatuses = [
  "matched",
  "pending",
  "ambiguous",
  "contended",
  "noCandidate",
  "invalidated",
] as const;
export type BankLineStatus = (typeof bankLineStatuses)[number];

const id = z.uuidv4();
const lineNo = z.number().int().min(1).max(2000);

export const bankMatchIdSchema = id;
export const bankLineNoSchema = z.coerce.number().int().min(1).max(2000);
/** Auto-match and unmatch take no fields; the body is still JSON, as for every command. */
export const bankMatchCommandSchema = z.strictObject({});
export const bankMatchRequestSchema = z.strictObject({
  statementId: id,
  lineNo,
  entryId: id,
  journalLineNo: lineNo,
  confirmCrossPeriod: z.boolean().optional(),
});
/** A page after `cursor`, the `nextCursor` of the previous page. */
const pageQuery = z.strictObject({ cursor: z.string().max(80).optional() });
export const bankReconciliationQuerySchema = pageQuery;
/** FG26-C §6: `amount=cent` lists the lines one minor unit away, the ones a correction may take. */
export const bankCandidatesQuerySchema = pageQuery.extend({
  amount: z.enum(["equal", "cent"]).optional(),
});

// The responses the page reads.
export const bankLineMatchSchema = z.strictObject({
  id,
  rule: z.enum(bankMatchRules),
  entryId: id.nullable(),
  journalLineNo: z.number().nullable(),
  dayGap: z.number(),
});
export const bankAutoMatchResultSchema = z.strictObject({
  matched: z.number(),
  ambiguous: z.array(z.number()),
  contended: z.array(z.number()),
});
export const bankUnmatchResultSchema = z.strictObject({ unmatched: z.literal(true) });
const journalLine = z.strictObject({
  entryId: id,
  journalLineNo: z.number(),
  date: z.string(),
  amount: z.string(),
  sourceRef: z.string(),
  memo: z.string(),
});
export const bankCandidatesSchema = z.strictObject({
  items: z.array(journalLine.extend({ dayGap: z.number() })),
  nextCursor: z.string().nullable(),
});
export const bankReconciliationSchema = z.strictObject({
  bEnd: z.string(),
  tOut: z.string(),
  tAhead: z.string(),
  difference: z.string(),
  /**
   * 未达账项: the journal lines `tOut` sums, in date order, one page at a time. FG26-C §6:
   * `settled` marks a reversed entry or a reversal — in `tOut`, yet no bank line will come for it.
   */
  outstanding: z.array(journalLine.extend({ settled: z.boolean() })),
  nextCursor: z.string().nullable(),
  /** 待记账: statement lines without a valid match. */
  unmatchedLines: z.array(z.number()),
});

export type BankMatchRequest = z.infer<typeof bankMatchRequestSchema>;
export type BankLineMatch = z.infer<typeof bankLineMatchSchema>;
export type BankAutoMatchResult = z.infer<typeof bankAutoMatchResultSchema>;
export type BankJournalLine = z.infer<typeof journalLine>;
export type BankCandidates = z.infer<typeof bankCandidatesSchema>;
export type BankReconciliation = z.infer<typeof bankReconciliationSchema>;

export type BankMatchRefusal =
  | "statement_voided"
  | "statement_completed"
  | "already_matched"
  | "not_candidate"
  | "reverse_required";
/** §5 manual match: created 201; a broken match rule 400; a clash with recorded work 409. */
export type BankMatchOutcome =
  | { readonly status: "matched"; readonly match: BankLineMatch }
  | { readonly status: "invalid"; readonly reason: "amount_mismatch" | "cross_period_unconfirmed" }
  | {
      readonly status: "conflict";
      readonly reason: BankMatchRefusal;
      /** With `reverse_required`: the adjustments whose BANK entries must be reversed first. */
      readonly adjustments?: readonly string[];
    };
export type BankUnmatchOutcome =
  | { readonly status: "unmatched" }
  | {
      readonly status: "conflict";
      readonly reason:
        | "statement_completed"
        | "statement_voided"
        | "reverse_required"
        | "not_valid";
    };
export type BankAutoMatchOutcome =
  | { readonly status: "matched"; readonly result: BankAutoMatchResult }
  | { readonly status: "conflict"; readonly reason: "statement_completed" | "statement_voided" };
export type BankReconciliationOutcome =
  | { readonly status: "ok"; readonly reconciliation: BankReconciliation }
  | { readonly status: "invalid"; readonly reason: "amount_range" };
