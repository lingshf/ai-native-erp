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

export const bankKeys = {
  accounts: (company: string) => ["bank-accounts", company],
  statements: (company: string, bankAccount: string) => ["bank-statements", company, bankAccount],
  statement: (company: string, id: string) => ["bank-statement", company, id],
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

export type Preview = Awaited<ReturnType<typeof postPreview>>;
export type StatementSummary = Awaited<ReturnType<typeof fetchStatements>>["items"][number];
export type StatementDetail = Awaited<ReturnType<typeof fetchStatement>>;

/** An issue with the sentence that names it: a known code, else "unknown" with the code. */
export interface Refusal {
  readonly issue: BankStatementIssue;
  readonly key: BankKey;
}
const isKey = (key: string): key is BankKey => Object.hasOwn(bankEn, key);
export function refusalOf(issue: BankStatementIssue): Refusal {
  const key = `bankStatement.error.${issue.code}`;
  return { issue, key: isKey(key) ? key : "bankStatement.error.unknown" };
}

const fieldOf = (field: unknown) => bankStatementFields.find((known) => known === field);

/** A refused request as an issue (`reason`, and `field` / `line` when the service named one). */
export function issueOfError(error: unknown): BankStatementIssue | null {
  if (!(error instanceof MasterDataFailure) || error.kind !== "http" || !error.detail) return null;
  if (error.detail.code === "PAYLOAD_TOO_LARGE") return { code: "too_large", field: "csv" };
  const { reason, field, line } = error.detail.params;
  if (typeof reason !== "string") return null;
  const named = fieldOf(field);
  const lineNo = Number(line);
  return {
    code: reason,
    ...(named ? { field: named } : {}),
    ...(line !== undefined && Number.isInteger(lineNo) ? { line: lineNo } : {}),
  };
}
