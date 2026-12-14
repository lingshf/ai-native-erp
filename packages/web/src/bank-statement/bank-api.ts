import {
  type BankStatementForm,
  type BankStatementIssue,
  bankAccountSchema,
  bankStatementFields,
  bankAccountsSchema,
  bankStatementDetailSchema,
  bankStatementPageSchema,
  bankStatementPreviewSchema,
  bankStatementReceiptSchema,
} from "@erp/core/contracts/bank-statement";
import {
  type BankMatchRequest,
  bankAutoMatchResultSchema,
  bankCandidatesSchema,
  bankLineMatchSchema,
  bankReconciliationSchema,
  bankUnmatchResultSchema,
} from "@erp/core/contracts/bank-matching";
import {
  type BankAdjustmentRequest,
  bankAdjustmentReceiptSchema,
  bankCompletedSchema,
  bankPostingPreviewSchema,
  bankReopenedSchema,
  bankReversalReceiptSchema,
} from "@erp/core/contracts/bank-closing";
import type { ContractSchema } from "@erp/core/contracts/master-data";
import { MasterDataFailure, masterRequest } from "../master-data-client.ts";
import { type BankKey, bankEn } from "./bank-labels-en.ts";

// FG26-A §9: the bank account and statement routes this page calls, their cache keys and what a
// refusal says.
const base = (company: string) => `/api/v1/companies/${encodeURIComponent(company)}`;
const statementPath = (company: string, id: string) =>
  `${base(company)}/bank-statements/${encodeURIComponent(id)}`;
const post = <T>(path: string, schema: ContractSchema<T>, body: unknown) =>
  masterRequest(path, schema, { method: "POST", body });

const statementSummarySchema = bankStatementPageSchema.shape.items.element;

const candidatesOf = (company: string, id: string) => ["bank-candidates", company, id];
export const bankKeys = {
  accounts: (company: string) => ["bank-accounts", company],
  statements: (company: string, bankAccount: string) => ["bank-statements", company, bankAccount],
  statement: (company: string, id: string) => ["bank-statement", company, id],
  /** Every line's candidates of one statement; a line's own key adds its number. */
  candidatesOf,
  candidates: (company: string, id: string, lineNo: number) => [
    ...candidatesOf(company, id),
    lineNo,
  ],
  /** FG26-C §6: the entry lines one cent away that a correction of the line may take. */
  centCandidates: (company: string, id: string, lineNo: number) => [
    ...candidatesOf(company, id),
    lineNo,
    "cent",
  ],
  reconciliation: (company: string, id: string) => ["bank-reconciliation", company, id],
};

export const fetchAccounts = (company: string, signal: AbortSignal) =>
  masterRequest(`${base(company)}/bank-accounts`, bankAccountsSchema, { signal });
export const postAccount = (company: string, accountCode: string, name: string) =>
  post(`${base(company)}/bank-accounts`, bankAccountSchema, {
    commandKey: crypto.randomUUID(),
    accountCode,
    name,
  });
export const fetchStatements = (
  company: string,
  bankAccount: string,
  cursor: string,
  signal: AbortSignal,
) =>
  masterRequest(
    `${base(company)}/bank-statements?${new URLSearchParams({ bankAccount, ...(cursor ? { cursor } : {}) })}`,
    bankStatementPageSchema,
    { signal },
  );
export const fetchStatement = (company: string, id: string, page: string, signal: AbortSignal) =>
  masterRequest(
    `${statementPath(company, id)}${page ? `?${new URLSearchParams({ page })}` : ""}`,
    bankStatementDetailSchema,
    { signal },
  );
export const postPreview = (company: string, form: BankStatementForm) =>
  post(`${base(company)}/bank-statements/preview`, bankStatementPreviewSchema, form);
export const postConfirm = (
  company: string,
  form: BankStatementForm,
  confirm: { commandKey: string; fingerprint: string },
) => post(`${base(company)}/bank-statements`, bankStatementReceiptSchema, { ...form, ...confirm });
/** Every command is JSON, so void sends an empty object (§9). */
export const postVoid = (company: string, id: string) =>
  post(`${statementPath(company, id)}/void`, statementSummarySchema, {});

// FG26-B §5, §7: matching a statement's lines and its read-only reconciliation view.
const matchesPath = (company: string) => `${base(company)}/bank-matches`;
export const postAutoMatch = (company: string, id: string) =>
  post(`${statementPath(company, id)}/auto-match`, bankAutoMatchResultSchema, {});
/** A line's candidates: equal in amount, or (FG26-C §6) one cent away for a correction. */
export const fetchCandidates = (
  company: string,
  line: { id: string; lineNo: number },
  cursor: string,
  signal: AbortSignal,
  amount: "equal" | "cent" = "equal",
) => {
  const query = new URLSearchParams({
    ...(cursor ? { cursor } : {}),
    ...(amount === "cent" ? { amount } : {}),
  });
  return masterRequest(
    `${statementPath(company, line.id)}/lines/${line.lineNo}/candidates${query.size ? `?${query}` : ""}`,
    bankCandidatesSchema,
    { signal },
  );
};
export const postMatch = (company: string, request: BankMatchRequest) =>
  post(matchesPath(company), bankLineMatchSchema, request);
export const postUnmatch = (company: string, matchId: string) =>
  post(
    `${matchesPath(company)}/${encodeURIComponent(matchId)}/unmatch`,
    bankUnmatchResultSchema,
    {},
  );
export const fetchReconciliation = (
  company: string,
  id: string,
  cursor: string,
  signal: AbortSignal,
) =>
  masterRequest(
    `${statementPath(company, id)}/reconciliation${cursor ? `?${new URLSearchParams({ cursor })}` : ""}`,
    bankReconciliationSchema,
    { signal },
  );

// FG26-C §6, §7: adjustments, corrections and their reversal, each previewed then approved with
// the preview's fingerprint; completing and reopening a statement.
/** What approving a preview sends: its fingerprint and the command key made for it. */
export interface Approval {
  readonly commandKey: string;
  readonly fingerprint: string;
}
const adjustmentsPath = (company: string) => `${base(company)}/bank-adjustments`;
const reversalPath = (company: string, adjustmentId: string) =>
  `${adjustmentsPath(company)}/${encodeURIComponent(adjustmentId)}/reverse`;
const datedBody = (date: string) => (date ? { date } : {});
export const postAdjustmentPreview = (company: string, request: BankAdjustmentRequest) =>
  post(`${adjustmentsPath(company)}/preview`, bankPostingPreviewSchema, request);
export const postAdjustment = (
  company: string,
  request: BankAdjustmentRequest,
  approval: Approval,
) =>
  post(adjustmentsPath(company), bankAdjustmentReceiptSchema, {
    ...request,
    ...approval,
    approve: true,
  });
/** `date` empty: the service's default reversal date (§6). */
export const postReversalPreview = (company: string, adjustmentId: string, date: string) =>
  post(reversalPath(company, adjustmentId), bankPostingPreviewSchema, datedBody(date));
export const postReversal = (
  company: string,
  adjustmentId: string,
  date: string,
  approval: Approval,
) =>
  post(reversalPath(company, adjustmentId), bankReversalReceiptSchema, {
    ...datedBody(date),
    ...approval,
    approve: true,
  });
export const postComplete = (company: string, id: string) =>
  post(`${statementPath(company, id)}/complete`, bankCompletedSchema, {});
export const postReopen = (company: string, id: string, reason: string) =>
  post(`${statementPath(company, id)}/reopen`, bankReopenedSchema, { reason });

export type Preview = Awaited<ReturnType<typeof postPreview>>;
export type PostingPreview = Awaited<ReturnType<typeof postAdjustmentPreview>>;
export type StatementSummary = Awaited<ReturnType<typeof fetchStatements>>["items"][number];
export type StatementDetail = Awaited<ReturnType<typeof fetchStatement>>;
export type DetailLine = StatementDetail["lines"][number];
export type Candidate = Awaited<ReturnType<typeof fetchCandidates>>["items"][number];
export type Reconciliation = Awaited<ReturnType<typeof fetchReconciliation>>;

/**
 * An issue with the sentence that names it: a known code, else "unknown" with the code. `params`
 * are the service's listed lines, statements, difference or adjustments (FG26-C §6, §7).
 */
export interface Refusal {
  readonly issue: BankStatementIssue;
  readonly key: BankKey;
  readonly params?: Readonly<Record<string, string>>;
}
const isKey = (key: string): key is BankKey => Object.hasOwn(bankEn, key);
export function refusalOf(
  issue: BankStatementIssue,
  params?: Readonly<Record<string, string>>,
): Refusal {
  const key = `bankStatement.error.${issue.code}`;
  return {
    issue,
    key: isKey(key) ? key : "bankStatement.error.unknown",
    ...(params && { params }),
  };
}

/** The refusal's text params: everything the service listed except the reason itself. */
export function paramsOfError(error: unknown): Record<string, string> {
  if (!(error instanceof MasterDataFailure) || !error.detail) return {};
  const { reason: _reason, ...listed } = error.detail.params;
  return Object.fromEntries(
    Object.entries(listed).flatMap(([name, value]) =>
      typeof value === "string" ? [[name, value]] : [],
    ),
  );
}

/** §6: a reversal dated before its correction chain's latest entry keeps the journals' own error. */
const chainDateKey = "api.error.journals.correction";
const beforeChain = (fieldErrors: readonly { path: string; messageKey: string }[]) =>
  fieldErrors.some((issue) => issue.path === "date" && issue.messageKey === chainDateKey);

const fieldOf = (field: unknown) => bankStatementFields.find((known) => known === field);

/** A refused request as an issue (`reason`, and `field` / `line` when the service named one). */
export function issueOfError(error: unknown): BankStatementIssue | null {
  if (!(error instanceof MasterDataFailure) || error.kind !== "http" || !error.detail) return null;
  if (error.detail.code === "PAYLOAD_TOO_LARGE") return { code: "too_large", field: "csv" };
  const { reason, field, line } = error.detail.params;
  if (typeof reason !== "string")
    return beforeChain(error.detail.fieldErrors) ? { code: "reversal_date" } : null;
  const named = fieldOf(field);
  const lineNo = Number(line);
  return {
    code: reason,
    ...(named ? { field: named } : {}),
    ...(line !== undefined && Number.isInteger(lineNo) ? { line: lineNo } : {}),
  };
}
