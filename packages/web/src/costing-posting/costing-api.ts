import type { CostingPostingRequest } from "@erp/core/contracts/costing-posting";
import {
  costingPreviewResultSchema,
  costingReceiptSchema,
  costingReversalPreviewSchema,
  costingRunDetailSchema,
  costingRunPageSchema,
} from "@erp/core/contracts/costing-posting-schema";
import type { ContractSchema } from "@erp/core/contracts/master-data";
import { MasterDataFailure, masterRequest } from "../master-data-client.ts";
import type { CostingKey } from "./costing-labels.ts";

// GL-COST-01 §5: the cost posting routes this page calls, their cache keys and what a refusal says.
const base = (company: string) =>
  `/api/v1/companies/${encodeURIComponent(company)}/costing-postings`;
const runPath = (company: string, runId: string) => `${base(company)}/${encodeURIComponent(runId)}`;
const post = <T>(path: string, schema: ContractSchema<T>, body: unknown) =>
  masterRequest(path, schema, { method: "POST", body });

export const costingKeys = {
  runs: (company: string) => ["costing-runs", company],
  run: (company: string, runId: string) => ["costing-run", company, runId],
};

export const fetchRuns = (company: string, cursor: string, signal: AbortSignal) =>
  masterRequest(
    `${base(company)}${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
    costingRunPageSchema,
    { signal },
  );
export const fetchRun = (company: string, runId: string, signal: AbortSignal) =>
  masterRequest(runPath(company, runId), costingRunDetailSchema, { signal });
export const postPreview = (company: string, request: CostingPostingRequest) =>
  post(`${base(company)}/preview`, costingPreviewResultSchema, request);
export const postConfirm = (company: string, request: CostingPostingRequest, fingerprint: string) =>
  post(base(company), costingReceiptSchema, { ...request, fingerprint });
export const postReversalPreview = (company: string, runId: string, accountingDate: string) =>
  post(`${runPath(company, runId)}/reversal/preview`, costingReversalPreviewSchema, {
    accountingDate,
  });
export const postReversal = (
  company: string,
  runId: string,
  accountingDate: string,
  fingerprint: string,
) =>
  post(`${runPath(company, runId)}/reversal`, costingReceiptSchema, {
    accountingDate,
    fingerprint,
  });

export type Preview = Awaited<ReturnType<typeof postPreview>>;
export type PreviewOk = Extract<Preview, { status: "ok" }>;
export type RunSummary = Awaited<ReturnType<typeof fetchRuns>>["items"][number];
export type RunDetail = Awaited<ReturnType<typeof fetchRun>>;

/** One refusal as the page shows it: the field it belongs to (if any) and its sentence. */
export interface Refusal {
  readonly path: string;
  readonly key: CostingKey;
}
const knownCodes: ReadonlySet<string> = new Set([
  "account_missing",
  "account_inactive",
  "account_manual",
  "account_control",
  "account_kind",
  "account_duplicate",
  "nothing_to_post",
  "amount_too_large",
  "currency_scale",
  "plan_mismatch",
  "already_posted",
  "already_reversed",
  "stale",
  "id_collision",
  "method_not_applicable",
  "pool_count_mismatch",
]);

/** A coded issue (preview `invalid` or a refused write); job costing input codes stay beside their cells. */
export function refusalOf(path: string, code: string): Refusal {
  if (path === "inputs") return { path, key: "costing.error.inputs" };
  const key = knownCodes.has(code)
    ? (`costing.error.${code}` as CostingKey)
    : "costing.error.format";
  return { path, key };
}

/** What a failed request means here, or null when only [Retry] can help (network, 5xx, unknown). */
export function refusalOfError(error: unknown): Refusal | null {
  if (!(error instanceof MasterDataFailure) || error.kind !== "http" || !error.detail) return null;
  const { params, fieldErrors } = error.detail;
  if (typeof params.reason === "string") return refusalOf(String(params.path ?? ""), params.reason);
  const [field] = fieldErrors;
  if (!field) return null;
  const key = field.messageKey.endsWith(".period")
    ? "costing.error.period"
    : "costing.error.format";
  return { path: "accountingDate", key };
}
