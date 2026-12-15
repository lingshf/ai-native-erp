import { useMutation, useQuery } from "@tanstack/react-query";
import type { DeferralEntryPreview } from "@erp/core/contracts/deferral-schedule";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import type { Language } from "../ui/labels.ts";
import {
  type PeriodAction,
  type SignedConfirm,
  confirmEntry,
  deferralKeys,
  minorText,
  previewEntry,
} from "./deferral-api.ts";
import type { DeferralText } from "./deferral-labels.ts";
import { ActionError, useSignedConfirm } from "./deferral-shared.tsx";

type Shown = { t: DeferralText; language: Language };
export type PeriodTarget = { period: string; action: PeriodAction };

/** The DEFER journal the confirm would write: its date and its two lines. */
function EntryLines({ entry, t, language }: Shown & { entry: DeferralEntryPreview }) {
  return (
    <>
      <p>
        {t("deferral.entry.date")}: {entry.date}
      </p>
      <div className="grid-wrap">
        <table className="grid" aria-label={t("deferral.entry.lines")}>
          <thead>
            <tr>
              <th scope="col">{t("deferral.entry.account")}</th>
              <th scope="col">{t("deferral.entry.debit")}</th>
              <th scope="col">{t("deferral.entry.credit")}</th>
            </tr>
          </thead>
          <tbody>
            {entry.lines.map((line) => (
              <tr key={`${line.account} ${line.debitMinor}`}>
                <th scope="row">{`${line.account} ${line.name}`}</th>
                <td className="num">
                  {line.debitMinor ? minorText(line.debitMinor, language) : ""}
                </td>
                <td className="num">
                  {line.creditMinor ? minorText(line.creditMinor, language) : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * §6 / §7: [Post] or [Reverse] opens this layer, which previews the entry first; [Confirm] sends
 * the preview's fingerprint. A refusal (out of order, period closed, stale…) is said in words.
 */
export function PeriodDialog({
  company,
  scheduleId,
  target,
  t,
  language,
  onClose,
  onDone,
}: Shown & {
  company: string;
  scheduleId: string;
  target: PeriodTarget;
  onClose: () => void;
  onDone: () => void;
}) {
  const dialog = useModalDialog(onClose);
  const { period, action } = target;
  const preview = useQuery({
    queryKey: deferralKeys.entry(company, scheduleId, period, action),
    meta: { company },
    queryFn: ({ signal }) => previewEntry(company, scheduleId, period, action, signal),
    retry: false,
    gcTime: 0,
  });
  const sign = useSignedConfirm();
  const confirm = useMutation({
    mutationFn: (signed: SignedConfirm) =>
      confirmEntry(company, scheduleId, period, action, signed),
    onSuccess: onDone,
  });
  // [Retry] after a failed confirm resends that confirm, key and all; otherwise it re-reads.
  const retry = () => {
    if (confirm.isError && confirm.variables) confirm.mutate(confirm.variables);
    else void preview.refetch();
  };
  const entry = preview.data;
  const titleKey = action === "post" ? "deferral.entry.post" : "deferral.entry.reverse";
  const confirmKey =
    action === "post" ? "deferral.entry.confirmPost" : "deferral.entry.confirmReverse";
  return (
    <dialog aria-modal="true" aria-labelledby="deferral-entry-title" {...dialog}>
      <h2 id="deferral-entry-title">{t(titleKey, { period })}</h2>
      {preview.isPending && <p role="status">{t("master.loading")}</p>}
      {entry && <EntryLines entry={entry} t={t} language={language} />}
      <ActionError error={confirm.error ?? preview.error} retry={retry} t={t} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("deferral.close")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!entry || confirm.isPending}
          onClick={() => entry && confirm.mutate(sign(entry.fingerprint))}
        >
          {t(confirmKey)}
        </button>
      </div>
    </dialog>
  );
}
