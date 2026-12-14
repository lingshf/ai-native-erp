import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type {
  DeferralKind,
  DeferralMethod,
  DeferralScheduleRequest,
} from "@erp/core/contracts/deferral-schedule";
import {
  type SignedConfirm,
  type WireIssue,
  createSchedule,
  deferralKeys,
  issueOfError,
  minorOfText,
  previewSchedule,
  reasonOfError,
} from "./deferral-api.ts";
import { scheduleLink, useSignedConfirm } from "./deferral-shared.tsx";

/** The text fields as typed; the amount stays text until it is sent. */
export type ScheduleFields = {
  readonly name: string;
  readonly amount: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly balanceAccount: string;
  readonly plAccount: string;
  readonly sourceJournalId: string;
};
export type FieldName = keyof ScheduleFields;
type PreviewResult = Awaited<ReturnType<typeof previewSchedule>>;
type Asked = { key: string; request: DeferralScheduleRequest };
type Confirmed = { request: DeferralScheduleRequest; signed: SignedConfirm };

const blank: ScheduleFields = {
  name: "",
  amount: "",
  startDate: "",
  endDate: "",
  balanceAccount: "",
  plAccount: "",
  sourceJournalId: "",
};

function requestOf(
  kind: DeferralKind | null,
  method: DeferralMethod | null,
  fields: ScheduleFields,
): DeferralScheduleRequest {
  const { amount, ...typed } = fields;
  return { kind, method, ...typed, totalMinor: minorOfText(amount) };
}

/** The issues a preview listed, or the one a refused confirm named. */
function issuesOf(result: PreviewResult | null, error: unknown): readonly WireIssue[] {
  const refused = issueOfError(error);
  if (refused) return [refused];
  return result?.status === "invalid" ? result.issues : [];
}

/**
 * §2 / §11: type and method start unpicked (OQ-08: no default); a preview belongs to the request
 * it was asked for, so any edit hides it, and [Confirm] sends that preview's fingerprint.
 */
export function useScheduleForm(company: string) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [kind, setKind] = useState<DeferralKind | null>(null);
  const [method, setMethod] = useState<DeferralMethod | null>(null);
  const [fields, setFields] = useState(blank);
  const request = requestOf(kind, method, fields);
  const requestKey = JSON.stringify(request);
  const preview = useMutation({
    mutationFn: (asked: Asked) =>
      previewSchedule(company, asked.request).then((result) => ({ key: asked.key, result })),
  });
  const sign = useSignedConfirm();
  const confirm = useMutation({
    mutationFn: (sent: Confirmed) => createSchedule(company, sent.request, sent.signed),
    onSuccess: ({ scheduleId }) => {
      void client.invalidateQueries({ queryKey: deferralKeys.schedules(company) });
      navigate(scheduleLink(company, scheduleId));
    },
  });
  const ask = () => {
    confirm.reset();
    preview.mutate({ key: requestKey, request });
  };
  const shown = preview.data?.key === requestKey ? preview.data.result : null;
  const failure = confirm.error ?? preview.error;
  const conflict = issueOfError(failure) ? null : reasonOfError(failure);
  return {
    kind,
    setKind,
    method,
    setMethod,
    fields,
    setField: (name: FieldName, value: string) =>
      setFields((before) => ({ ...before, [name]: value })),
    result: shown,
    stalePreview: preview.data !== undefined && !shown,
    issues: issuesOf(shown, failure),
    conflict,
    failure: failure && !conflict && !issueOfError(failure) ? failure : null,
    busy: preview.isPending || confirm.isPending,
    ask,
    // [Retry] after a failed confirm resends that same confirm, so a lost response replays.
    retry: () => (confirm.isError && confirm.variables ? confirm.mutate(confirm.variables) : ask()),
    confirm: (fingerprint: string) => confirm.mutate({ request, signed: sign(fingerprint) }),
  };
}

export type ScheduleForm = ReturnType<typeof useScheduleForm>;
