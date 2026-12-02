import { useEffect, useRef, useState } from "react";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { Field } from "./field.tsx";
import { type Run, postCancel, postCancelPreview } from "./revaluation-api.ts";
import { Problem, fieldText } from "./revaluation-problem.tsx";
import { useAction } from "./use-action.ts";

type CancelPreview = Awaited<ReturnType<typeof postCancelPreview>>;

/** What a cancel reverses: the unrealized objects and the journal lines it writes. */
const summaryOf = ({ summary }: CancelPreview) => ({
  objects: summary.unrealizedCount,
  lines: summary.journals.reduce((sum, journal) => sum + journal.lines, 0),
});

/**
 * D821 12: accounting date (the run's by default) → cancel preview → [Confirm cancel] with its
 * fingerprint. Refusals keep the dialog open; Esc closes it and the caller restores the focus.
 */
export function CancelDialog({
  t,
  company,
  run,
  onClose,
  onDone,
}: {
  t: FxRevaluationText;
  company: string;
  run: Run;
  onClose: () => void;
  onDone: () => void;
}) {
  const dialog = useModalDialog(onClose);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);
  const [accountingDate, setAccountingDate] = useState(run.accountingDate);
  // A preview belongs to the day it was asked for: a late answer for an edited day never counts.
  const [shown, setShown] = useState<{ date: string; preview: CancelPreview } | null>(null);
  const preview = shown?.date === accountingDate ? shown.preview : null;
  const { busy, failure, act, retry } = useAction();
  const ask = () => {
    const date = accountingDate;
    act(
      () => postCancelPreview(company, run.runId, date),
      (next) => setShown({ date, preview: next }),
    );
  };
  const confirm = (fingerprint: string) =>
    act(() => postCancel(company, run.runId, { accountingDate, fingerprint }), onDone);
  return (
    <dialog aria-modal="true" aria-labelledby="fxr-cancel-title" {...dialog}>
      <h2 id="fxr-cancel-title">{t("fx.cancel.title", { runId: run.runId })}</h2>
      <Field
        id="fxr-cancel-accountingDate"
        label={t("fx.accountingDate")}
        error={fieldText(t, failure, "accountingDate")}
      >
        {(aria) => (
          <input
            {...aria}
            ref={first}
            type="date"
            required
            value={accountingDate}
            onChange={(event) => setAccountingDate(event.target.value)}
          />
        )}
      </Field>
      {preview && <p>{t("fx.cancel.summary", summaryOf(preview))}</p>}
      <Problem
        t={t}
        error={failure}
        company={company}
        fields={["accountingDate"]}
        onRetry={retry}
      />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("fx.close")}
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={ask}>
          {t("fx.preview")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !preview}
          onClick={() => preview && confirm(preview.fingerprint)}
        >
          {t("fx.cancel.confirm")}
        </button>
      </div>
    </dialog>
  );
}
