import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { BankStatementForm } from "@erp/core/contracts/bank-statement";
import {
  type Preview,
  type Refusal,
  bankKeys,
  issueOfError,
  postConfirm,
  postPreview,
  refusalOf,
} from "./bank-api.ts";
import { statementLink } from "./bank-shared.tsx";

/** The six typed fields (§3); the bank account comes from the address, the CSV from file or paste. */
export const typedFields = [
  "number",
  "startDate",
  "endDate",
  "opening",
  "closing",
  "replacesNumber",
] as const;
export type TypedField = (typeof typedFields)[number];
type Typed = Record<TypedField, string>;
type ConfirmRequest = { form: BankStatementForm; commandKey: string; fingerprint: string };
const empty: Typed = {
  number: "",
  startDate: "",
  endDate: "",
  opening: "",
  closing: "",
  replacesNumber: "",
};

function formOf(bankAccount: string, typed: Typed, csv: string): BankStatementForm {
  const { replacesNumber, ...required } = typed;
  const replaces = replacesNumber.trim();
  return { bankAccount, ...required, ...(replaces ? { replacesNumber: replaces } : {}), csv };
}

/** What the preview or the confirm refused, in the service's order. */
function refusalsOf(preview: Preview | null, error: unknown): readonly Refusal[] {
  const refused = issueOfError(error);
  if (refused) return [refusalOf(refused)];
  if (preview?.status !== "invalid") return [];
  return preview.issues.map((issue) => refusalOf(issue));
}

/**
 * §11: the import form. A preview belongs to the form it was asked for, so any edit hides it, and
 * [Confirm import] sends that preview's fingerprint with a command key made once per preview, so
 * a retried confirm replays rather than imports twice (§4 step 5). [Retry] replays a failed confirm
 * only while the form is unchanged; after an edit it previews the form as it now stands.
 */
export function useImportForm(company: string, bankAccount: string) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [typed, setTyped] = useState<Typed>(empty);
  const [csv, setCsv] = useState("");
  const form = formOf(bankAccount, typed, csv);
  const formKey = JSON.stringify(form);
  const preview = useMutation({
    mutationFn: (asked: BankStatementForm) =>
      postPreview(company, asked).then((result) => ({
        key: JSON.stringify(asked),
        commandKey: crypto.randomUUID(),
        result,
      })),
  });
  const confirm = useMutation({
    mutationFn: ({ form, ...confirm }: ConfirmRequest) => postConfirm(company, form, confirm),
    onSuccess: ({ id }) => {
      void client.invalidateQueries({ queryKey: bankKeys.statements(company, bankAccount) });
      navigate(statementLink(company, bankAccount, id));
    },
  });
  const asked = preview.data?.key === formKey && !preview.isError ? preview.data : null;
  const failure = confirm.error ?? preview.error;
  const failedConfirm =
    confirm.isError && JSON.stringify(confirm.variables?.form) === formKey
      ? confirm.variables
      : null;
  const ask = () => {
    confirm.reset();
    preview.mutate(form);
  };
  const post = () => {
    if (asked?.result.status !== "ok") return;
    const { commandKey } = asked;
    confirm.mutate({ form, commandKey, fingerprint: asked.result.fingerprint });
  };
  return {
    typed,
    setField: (field: TypedField, value: string) =>
      setTyped((before) => ({ ...before, [field]: value })),
    csv,
    setCsv,
    preview: asked?.result ?? null,
    refusals: refusalsOf(asked?.result ?? null, failure),
    failed: failure !== null && issueOfError(failure) === null,
    busy: preview.isPending || confirm.isPending,
    ask,
    post,
    retry: () => (failedConfirm ? confirm.mutate(failedConfirm) : ask()),
  };
}

export type ImportForm = ReturnType<typeof useImportForm>;
