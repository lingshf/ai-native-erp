import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  type CostingLineRole,
  type CostingPostingRequest,
  type CostingSourceType,
  type ProcessCostingMethod,
  costingRoles,
  processCostingRoles,
} from "@erp/core/contracts/costing-posting";
import type { JobCostingInputs } from "@erp/core/contracts/job-costing";
import type { ProcessCostingInputs } from "@erp/core/contracts/process-costing";
import {
  type Preview,
  type Refusal,
  costingKeys,
  postConfirm,
  postPreview,
  refusalOf,
  refusalOfError,
} from "./costing-api.ts";

/** The inputs block's current inputs, tagged with the source type whose block reported them. */
export type SourceInputs =
  | { readonly sourceType: "jobCosting"; readonly inputs: JobCostingInputs }
  | { readonly sourceType: "processCosting"; readonly inputs: ProcessCostingInputs };
type Accounts = Readonly<Partial<Record<CostingLineRole, string>>>;
type Head = { sourceRef: string; accountingDate: string };
type Issue = Extract<Preview, { status: "invalid" }>["issues"][number];

const today = () => new Date().toLocaleDateString("sv-SE");
const accountsOf = <Role extends CostingLineRole>(roles: readonly Role[], accounts: Accounts) =>
  Object.fromEntries(roles.map((role) => [role, accounts[role] ?? ""])) as Record<Role, string>;

/** The request on screen, or null while it cannot be asked: no inputs yet, or no method chosen. */
function requestOf(
  head: Head,
  source: SourceInputs | null,
  method: ProcessCostingMethod | null,
  accounts: Accounts,
): CostingPostingRequest | null {
  if (source?.sourceType === "jobCosting")
    return { ...source, ...head, accounts: accountsOf(costingRoles, accounts) };
  if (!source || !method) return null;
  return { ...source, ...head, method, accounts: accountsOf(processCostingRoles, accounts) };
}

/** A previewed issue as the page shows it; GL-COST-02 §2: a method refusal says why, beside the method. */
function issueRefusal(issue: Issue, sourceType: CostingSourceType): Refusal {
  if (issue.path === "method") {
    const { reason } = issue;
    const known = reason === "openingNotCompleted" || reason === "zeroEquivalentUnits";
    return {
      path: "method",
      key: known ? `costing.method.${reason}` : "costing.error.method_not_applicable",
    };
  }
  if (issue.path === "inputs" && sourceType === "processCosting")
    return { path: "inputs", key: "costing.error.processInputs" };
  return refusalOf(issue.path, issue.code);
}

/** The refusals a preview or a write names, each to be shown beside its field or above the actions. */
function refusalsOf(
  preview: Preview | null,
  error: unknown,
  sourceType: CostingSourceType,
): readonly Refusal[] {
  const refused = refusalOfError(error);
  if (refused) return [refused];
  if (preview?.status !== "invalid") return [];
  return preview.issues.map((issue) => issueRefusal(issue, sourceType));
}

/**
 * §1: source, the source type's inputs (the calculator's state and rules, reported by its block),
 * the method for process costing, and accounts. A preview belongs to the request it was asked for,
 * so any edit clears it, and [Post] sends that preview's fingerprint. GL-COST-02: switching the
 * source type clears inputs, method, accounts and preview.
 */
export function usePostingForm(company: string) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [sourceType, setSourceType] = useState<CostingSourceType>("jobCosting");
  const [sourceRef, setSourceRef] = useState("");
  const [accountingDate, setAccountingDate] = useState(today);
  const [source, setSource] = useState<SourceInputs | null>(null);
  const [method, setMethod] = useState<ProcessCostingMethod | null>(null);
  const [accounts, setAccounts] = useState<Accounts>({});
  const shownSource = source?.sourceType === sourceType ? source : null;
  const request = requestOf({ sourceRef, accountingDate }, shownSource, method, accounts);
  const requestKey = JSON.stringify(request);
  const preview = useMutation({
    mutationFn: (asked: { key: string; request: CostingPostingRequest }) =>
      postPreview(company, asked.request).then((result) => ({ key: asked.key, result })),
  });
  const confirm = useMutation({
    mutationFn: (asked: { request: CostingPostingRequest; fingerprint: string }) =>
      postConfirm(company, asked.request, asked.fingerprint),
    onSuccess: ({ runId }) => {
      void client.invalidateQueries({ queryKey: costingKeys.runs(company) });
      navigate(`/costing-postings/${runId}?${new URLSearchParams({ company })}`);
    },
  });
  const shown = preview.data?.key === requestKey ? preview.data.result : null;
  const current = shown && !preview.isError ? shown : null;
  const failure = confirm.error ?? preview.error;
  const ask = () => {
    confirm.reset();
    if (request) preview.mutate({ key: requestKey, request });
  };
  return {
    sourceType,
    setSourceType: (next: CostingSourceType) => {
      setSourceType(next);
      setSource(null);
      setMethod(null);
      setAccounts({});
      preview.reset();
      confirm.reset();
    },
    setSource,
    method,
    setMethod,
    request,
    sourceRef,
    accountingDate,
    accounts,
    setSourceRef: (value: string) => setSourceRef(value.trim().toUpperCase()),
    setAccountingDate,
    setAccount: (role: CostingLineRole, code: string) =>
      setAccounts((before) => ({ ...before, [role]: code })),
    preview: current?.status === "ok" ? current : null,
    refusals: refusalsOf(current, failure, sourceType),
    failure: failure && !refusalOfError(failure) ? failure : null,
    busy: preview.isPending || confirm.isPending,
    ask,
    post: (fingerprint: string) => request && confirm.mutate({ request, fingerprint }),
    retry: () => (confirm.isError && confirm.variables ? confirm.mutate(confirm.variables) : ask()),
  };
}

export type PostingForm = ReturnType<typeof usePostingForm>;
