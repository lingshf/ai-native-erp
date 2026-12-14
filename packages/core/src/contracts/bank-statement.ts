import { z } from "zod";
import { bankLineMatchSchema, bankLineStatuses } from "./bank-matching.ts";

// FG26-A (D1177, D1178) §2–§4, §9: bank accounts and imported bank statements on the wire. The
// service, the routes and the `/bank-statements` page all read these shapes and limits.

/** The largest amount in minor units any statement figure may reach (`amount_total`). */
export const BANK_MAX_MINOR = 9_007_199_254_740_991;
export const BANK_STATEMENT_MAX_LINES = 2000;
/** The UTF-8 bytes of the `csv` string as sent, before any normalization (§3). */
export const BANK_STATEMENT_MAX_BYTES = 400_000;
export const BANK_STATEMENTS_PAGE_SIZE = 50;
export const BANK_STATEMENT_LINES_PAGE_SIZE = 100;
export const BANK_CSV_HEADER = "date,amount,reference,description,bank_ref";

export const bankStatementStatuses = ["open", "completed", "voided"] as const;
export type BankStatementStatus = (typeof bankStatementStatuses)[number];
export const bankStatementFields = [
  "bankAccount",
  "number",
  "startDate",
  "endDate",
  "opening",
  "closing",
  "replacesNumber",
  "csv",
] as const;
export type BankStatementField = (typeof bankStatementFields)[number];

const commandKey = z.uuidv4();
const id = z.uuidv4();
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);
const shortText = z.string().max(80);
const amount = z.string().max(40);

export const bankAccountIdSchema = id;
export const bankStatementIdSchema = id;
export const bankAccountRequestSchema = z.strictObject({
  commandKey,
  accountCode: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(80),
});
/** The six form fields and the file; field rules come back as issues, so the strings stay loose. */
export const bankStatementFormSchema = z.strictObject({
  bankAccount: id,
  number: shortText,
  startDate: shortText,
  endDate: shortText,
  opening: amount,
  closing: amount,
  replacesNumber: shortText.optional(),
  csv: z.string(),
});
export const bankStatementConfirmSchema = bankStatementFormSchema.extend({
  commandKey,
  fingerprint,
});
export const bankStatementsQuerySchema = z.strictObject({
  bankAccount: id,
  cursor: z.string().max(80).optional(),
});
/** Void takes no fields; the body is still JSON, as for every command. */
export const bankStatementVoidSchema = z.strictObject({});
/** Any `page` text is accepted: the service falls back to the first or the last page (§11). */
export const bankStatementQuerySchema = z.strictObject({ page: z.string().max(20).optional() });

// The responses the page reads (masterRequest checks each before use).
export const bankAccountSchema = z.strictObject({
  id,
  accountCode: z.string(),
  name: z.string(),
  createdAt: z.string(),
});
export const bankAccountsSchema = z.strictObject({ items: z.array(bankAccountSchema) });
const line = z.strictObject({
  lineNo: z.number(),
  date: z.string(),
  amount: z.string(),
  reference: z.string(),
  description: z.string(),
  bankRef: z.string(),
});
/** One import problem: a form field, a CSV line (1 is the first row after the header), or both. */
const issue = z.strictObject({
  code: z.string(),
  field: z.enum(bankStatementFields).optional(),
  line: z.number().optional(),
});
export const bankStatementPreviewSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("ok"),
    lineCount: z.number(),
    deposits: z.string(),
    withdrawals: z.string(),
    lines: z.array(line),
    fingerprint,
  }),
  z.strictObject({
    status: z.literal("invalid"),
    lineCount: z.number(),
    lines: z.array(line),
    issues: z.array(issue),
  }),
]);
export const bankStatementReceiptSchema = z.strictObject({ id });
const summary = z.strictObject({
  id,
  bankAccount: id,
  number: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  opening: z.string(),
  closing: z.string(),
  lineCount: z.number(),
  status: z.enum(bankStatementStatuses),
  replacesNumber: z.string().nullable(),
  createdAt: z.string(),
});
export const bankStatementPageSchema = z.strictObject({
  items: z.array(summary),
  nextCursor: z.string().nullable(),
});
/**
 * FG26-B: each detail line also carries its match state (§11). FG26-C §6: `adjustments` are the
 * line's adjustments and corrections whose BANK entry still stands — the ones [Reverse] offers.
 */
const detailLine = line.extend({
  status: z.enum(bankLineStatuses),
  match: bankLineMatchSchema.nullable(),
  adjustments: z.array(id),
});
export const bankStatementDetailSchema = summary.extend({
  page: z.number(),
  pageCount: z.number(),
  lines: z.array(detailLine),
  /** FG26-C §7: every line whose match was lost, on any page; after completion it shows the warning. */
  invalidatedLines: z.array(z.number()),
});

export type BankAccountRequest = z.infer<typeof bankAccountRequestSchema>;
export type BankAccount = z.infer<typeof bankAccountSchema>;
export type BankStatementForm = z.infer<typeof bankStatementFormSchema>;
export type BankStatementConfirm = z.infer<typeof bankStatementConfirmSchema>;
export type BankStatementLine = z.infer<typeof line>;
export type BankStatementDetailLine = z.infer<typeof detailLine>;
export type BankStatementIssue = z.infer<typeof issue>;
export type BankStatementPreview = z.infer<typeof bankStatementPreviewSchema>;
export type BankStatementSummary = z.infer<typeof summary>;
export type BankStatementPage = z.infer<typeof bankStatementPageSchema>;
export type BankStatementDetail = z.infer<typeof bankStatementDetailSchema>;

/** §2: why an account cannot be registered (400), or why the command clashes (409). */
export type BankAccountOutcome =
  | { readonly status: "created" | "replayed"; readonly account: BankAccount }
  | {
      readonly status: "invalid";
      readonly reason:
        | "account_not_cash"
        | "account_inactive"
        | "account_purpose"
        | "currency_scale";
    }
  | { readonly status: "conflict"; readonly reason: "account_taken" | "command_reused" };
/** §4: a confirm writes once; a retry answers with what it wrote (200), even once voided. */
export type BankStatementConfirmOutcome =
  | { readonly status: "created" | "replayed"; readonly id: string }
  | { readonly status: "invalid"; readonly issue: BankStatementIssue }
  | { readonly status: "conflict"; readonly reason: "stale" | "command_reused" };
/** §4 void: only the account's latest open statement without live matching work. */
export type BankStatementVoidOutcome =
  | { readonly status: "voided"; readonly statement: BankStatementSummary }
  | { readonly status: "conflict"; readonly reason: "statement_completed" | "void_blocked" };
