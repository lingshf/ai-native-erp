import {
  type FxAccountCurrencyDto,
  type FxSettingsDto,
  fxAccountCurrencyPageSchema,
  fxAccountCurrencySchema,
  fxSettingsSchema,
} from "@erp/core/contracts/fx";
import {
  fxRevaluationCancelPreviewSchema,
  fxRevaluationCancelReceiptSchema,
  fxRevaluationLinePageSchema,
  fxRevaluationPreviewSchema,
  fxRevaluationReceiptSchema,
  fxRevaluationRunPageSchema,
} from "@erp/core/contracts/fx-revaluation";
import {
  type AccountDto,
  type ContractSchema,
  accountsPageSchema,
} from "@erp/core/contracts/master-data";
import type { InfiniteData, QueryClient, QueryKey } from "@tanstack/react-query";
import { MasterDataFailure, masterRequest } from "../master-data-client.ts";

// FX-08c: the FX-02/FX-07 endpoints the revaluation page calls and their cache keys.
export type Scope = "items" | "cash" | "gl";
export type SettingsInput = Omit<FxSettingsDto, "revision" | "recordedAt">;
const PAGE = "100";
const base = (company: string) => `/api/v1/companies/${encodeURIComponent(company)}`;
const query = (values: Record<string, string>) =>
  new URLSearchParams(Object.entries(values).filter(([, value]) => value)).toString();
const post = <T>(path: string, schema: ContractSchema<T>, body: unknown) =>
  masterRequest(path, schema, { method: "POST", body });
const runPath = (company: string, runId: string) =>
  `${base(company)}/fx-revaluations/${encodeURIComponent(runId)}`;

export const keys = {
  settings: (company: string, day: string) => ["fx-reval-settings", company, day],
  cash: (company: string) => ["fx-reval-cash", company],
  runs: (company: string) => ["fx-reval-runs", company],
  lines: (company: string, runId: string) => ["fx-reval-lines", company, runId],
  accounts: (company: string) => ["accounts", company, "fx-revaluation"],
};

/** Keeps the first page of `key` and reads it again: a write shows at the top. */
export function refetchFirstPage(client: QueryClient, key: QueryKey) {
  client.setQueryData<InfiniteData<unknown, string>>(key, (data) =>
    data ? { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) } : data,
  );
  return client.refetchQueries({ queryKey: key, exact: true });
}

/** Today's settings, or null when none is in effect today (`FX_POLICY_MISSING`, D821 13). */
export async function fetchEffectiveSettings(company: string, day: string, signal: AbortSignal) {
  try {
    const path = `${base(company)}/fx-settings/effective?${query({ date: day })}`;
    return await masterRequest(path, fxSettingsSchema, { signal });
  } catch (error) {
    if (reasonOf(error) === "FX_POLICY_MISSING") return null;
    throw error;
  }
}
export const postSettings = (company: string, input: SettingsInput) =>
  post(`${base(company)}/fx-settings`, fxSettingsSchema, input);

export const fetchCashPage = (company: string, cursor: string, signal: AbortSignal) =>
  masterRequest(
    `${base(company)}/account-currencies?${query({ limit: PAGE, cursor })}`,
    fxAccountCurrencyPageSchema,
    { signal },
  );
export const postCash = (company: string, input: Omit<FxAccountCurrencyDto, "recordedAt">) =>
  post(`${base(company)}/account-currencies`, fxAccountCurrencySchema, input);

export const fetchRunPage = (company: string, cursor: string, signal: AbortSignal) =>
  masterRequest(
    `${base(company)}/fx-revaluations?${query({ limit: PAGE, cursor })}`,
    fxRevaluationRunPageSchema,
    { signal },
  );
export const fetchLinePage = (
  company: string,
  runId: string,
  cursor: string,
  signal: AbortSignal,
) =>
  masterRequest(
    `${runPath(company, runId)}/lines?${query({ limit: PAGE, cursor })}`,
    fxRevaluationLinePageSchema,
    { signal },
  );

type RunInput = { scope: Scope; revaluationDate: string };
export const postPreview = (company: string, input: RunInput) =>
  post(`${base(company)}/fx-revaluations/preview`, fxRevaluationPreviewSchema, input);
export type Preview = Awaited<ReturnType<typeof postPreview>>;
export type Line = Preview["objects"][number];
export type Run = Awaited<ReturnType<typeof fetchRunPage>>["items"][number];
export const postConfirm = (company: string, input: RunInput & { fingerprint: string }) =>
  post(`${base(company)}/fx-revaluations`, fxRevaluationReceiptSchema, input);
export const postCancelPreview = (company: string, runId: string, accountingDate: string) =>
  post(`${runPath(company, runId)}/cancel/preview`, fxRevaluationCancelPreviewSchema, {
    accountingDate,
  });
export const postCancel = (
  company: string,
  runId: string,
  input: { accountingDate: string; fingerprint: string },
) => post(`${runPath(company, runId)}/cancel`, fxRevaluationCancelReceiptSchema, input);

/** Every account of the company, 500 a page (as the trade master account picker reads them). */
export async function fetchAccounts(company: string, signal: AbortSignal): Promise<AccountDto[]> {
  const items: AccountDto[] = [];
  let cursor = "";
  do {
    const path = `/api/v1/accounts?${query({ company, limit: "500", cursor })}`;
    const page = await masterRequest(path, accountsPageSchema, { signal });
    items.push(...page.items);
    cursor = page.nextCursor ?? "";
  } while (cursor);
  return items;
}

const detailOf = (error: unknown) =>
  error instanceof MasterDataFailure && error.kind === "http" ? error.detail : undefined;
/** The FX reason code a failed request carries (fx design §4), if any. */
export function reasonOf(error: unknown) {
  const reason = detailOf(error)?.params.reason;
  return typeof reason === "string" ? reason : undefined;
}
/** The reason's parameters, such as the date and currency of a missing rate. */
export const paramsOf = (error: unknown): Record<string, string> =>
  Object.fromEntries(
    Object.entries(detailOf(error)?.params ?? {}).map(([key, value]) => [key, String(value)]),
  );
/** The field a 400 names and its rule, from `api.error.fx.<rule>`. */
export function fieldIssueOf(error: unknown) {
  const issue = detailOf(error)?.fieldErrors[0];
  if (!issue || reasonOf(error)) return null;
  return { path: issue.path, rule: issue.messageKey.split(".").at(-1) ?? "format" };
}
export const statusOf = (error: unknown) =>
  error instanceof MasterDataFailure ? error.status : undefined;
