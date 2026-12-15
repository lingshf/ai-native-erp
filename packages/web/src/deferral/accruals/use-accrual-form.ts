import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { AccrualKind, AccrualRequest } from "@erp/core/contracts/accrual";
import { type SignedConfirm, type WireIssue, issueOfError, minorOfText } from "../deferral-api.ts";
import { useSignedConfirm } from "../deferral-shared.tsx";
import {
  accrualKeys,
  accrualLink,
  conflictOf,
  createAccrual,
  previewAccrual,
} from "./accrual-api.ts";
import { useSingleFlight } from "./use-single-flight.ts";

/** The text fields as typed; the amount stays text until it is sent. */
export type AccrualFields = {
  readonly name: string;
  readonly basis: string;
  readonly amount: string;
  readonly period: string;
  readonly balanceAccount: string;
  readonly plAccount: string;
};
export type AccrualFieldName = keyof AccrualFields;
type PreviewResult = Awaited<ReturnType<typeof previewAccrual>>;
type Asked = { key: string; request: AccrualRequest };
type Confirmed = { request: AccrualRequest; signed: SignedConfirm };

const blank: AccrualFields = {
  name: "",
  basis: "",
  amount: "",
  period: "",
  balanceAccount: "",
  plAccount: "",
};

function requestOf(kind: AccrualKind | null, fields: AccrualFields): AccrualRequest {
  const { amount, ...typed } = fields;
  return { kind, ...typed, amountMinor: minorOfText(amount) };
}

/** The issues a preview listed, or the one a refused create named (400 names the first). */
function issuesOf(result: PreviewResult | null, error: unknown): readonly WireIssue[] {
  const refused = issueOfError(error);
  if (refused) return [refused];
  return result?.status === "invalid" ? result.issues : [];
}

/**
 * §2 / §9: the type starts unpicked; a preview belongs to the request it was asked for, so a late
 * answer to an edited request is never shown and any edit hides the shown one. A refused confirm
 * keeps [Confirm] off until the next preview, whose fingerprint the next confirm sends.
 */
export function useAccrualForm(company: string) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [kind, setKind] = useState<AccrualKind | null>(null);
  const [fields, setFields] = useState(blank);
  const request = requestOf(kind, fields);
  const requestKey = JSON.stringify(request);
  const preview = useMutation({
    mutationFn: (asked: Asked) =>
      previewAccrual(company, asked.request).then((result) => ({ key: asked.key, result })),
  });
  const sign = useSignedConfirm();
  const once = useSingleFlight();
  const confirm = useMutation({
    mutationFn: (sent: Confirmed) => createAccrual(company, sent.request, sent.signed),
    onSuccess: ({ accrualId }) => {
      void client.invalidateQueries({ queryKey: accrualKeys.accruals(company) });
      navigate(accrualLink(company, accrualId));
    },
  });
  const ask = () => {
    confirm.reset();
    preview.mutate({ key: requestKey, request });
  };
  const shown = preview.data?.key === requestKey ? preview.data.result : null;
  const failure = confirm.error ?? preview.error;
  const fieldIssue = issueOfError(failure) !== null;
  const refused = fieldIssue || conflictOf(failure) !== null;
  return {
    kind,
    setKind,
    fields,
    request,
    setField: (name: AccrualFieldName, value: string) =>
      setFields((before) => ({ ...before, [name]: value })),
    result: shown,
    edited: preview.data !== undefined && !shown,
    issues: issuesOf(shown, failure),
    // A field issue is shown beside its field; a conflict or a lost request above the actions.
    failure: fieldIssue ? null : failure,
    canConfirm: !preview.isPending && !confirm.isPending && !(confirm.isError && refused),
    busy: preview.isPending || confirm.isPending,
    ask,
    // [Retry] after a lost confirm resends that same confirm, key and fingerprint, so it replays.
    retry: () => {
      const sent = confirm.variables;
      if (confirm.isError && sent) once(() => confirm.mutateAsync(sent));
      else ask();
    },
    confirm: (fingerprint: string) =>
      once(() => confirm.mutateAsync({ request, signed: sign(fingerprint) })),
  };
}

export type AccrualForm = ReturnType<typeof useAccrualForm>;
