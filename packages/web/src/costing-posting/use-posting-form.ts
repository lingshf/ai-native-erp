import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  type CostingAccounts,
  type CostingPostingRequest,
  type CostingRole,
  costingRoles,
} from "@erp/core/contracts/costing-posting";
import { useJobCosting } from "../management/use-job-costing.ts";
import {
  type Preview,
  type Refusal,
  costingKeys,
  postConfirm,
  postPreview,
  refusalOf,
  refusalOfError,
} from "./costing-api.ts";

const blankAccounts = Object.fromEntries(costingRoles.map((role) => [role, ""])) as Record<
  CostingRole,
  string
>;
const today = () => new Date().toLocaleDateString("sv-SE");

/** The refusals a preview or a write names, each to be shown beside its field or above the actions. */
function refusalsOf(preview: Preview | null, error: unknown): readonly Refusal[] {
  const refused = refusalOfError(error);
  if (refused) return [refused];
  if (preview?.status !== "invalid") return [];
  return preview.issues.map((issue) => refusalOf(issue.path, issue.code));
}

/**
 * §1: source, job costing inputs (MA-15's state and rules) and accounts. A preview belongs to the
 * request it was asked for, so any edit clears it, and [Post] sends that preview's fingerprint.
 */
export function usePostingForm(company: string) {
  const job = useJobCosting();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [sourceRef, setSourceRef] = useState("");
  const [accountingDate, setAccountingDate] = useState(today);
  const [accounts, setAccounts] = useState<CostingAccounts>(blankAccounts);
  const request: CostingPostingRequest = {
    sourceType: "jobCosting",
    sourceRef,
    accountingDate,
    inputs: job.inputs,
    accounts,
  };
  const requestKey = JSON.stringify(request);
  const preview = useMutation({
    mutationFn: (asked: { key: string; request: CostingPostingRequest }) =>
      postPreview(company, asked.request).then((result) => ({ key: asked.key, result })),
  });
  const confirm = useMutation({
    mutationFn: (fingerprint: string) => postConfirm(company, request, fingerprint),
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
    preview.mutate({ key: requestKey, request });
  };
  return {
    job,
    request,
    sourceRef,
    setSourceRef: (value: string) => setSourceRef(value.trim().toUpperCase()),
    setAccountingDate,
    setAccount: (role: CostingRole, code: string) =>
      setAccounts((before) => ({ ...before, [role]: code })),
    preview: current?.status === "ok" ? current : null,
    refusals: refusalsOf(current, failure),
    failure: failure && !refusalOfError(failure) ? failure : null,
    busy: preview.isPending || confirm.isPending,
    ask,
    post: (fingerprint: string) => confirm.mutate(fingerprint),
    retry: () => (confirm.isError && confirm.variables ? confirm.mutate(confirm.variables) : ask()),
  };
}

export type PostingForm = ReturnType<typeof usePostingForm>;
