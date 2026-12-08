import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import {
  type RunDetail,
  postReversal,
  postReversalPreview,
  refusalOfError,
} from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";
import { PostingLines, activityOrigin, jobOrigin, processOrigin } from "./posting-lines.tsx";

type ReversalPreview = Awaited<ReturnType<typeof postReversalPreview>>;
type Asked = { date: string; preview: ReversalPreview };
type Shown = { t: CostingText; preferences: Preferences };

/** The swapped lines, their roles' origins taken from the run's own source type. */
function ReversalLines({
  run,
  preview,
  t,
  preferences,
}: Shown & { run: RunDetail; preview: Extract<ReversalPreview, { status: "ok" }> }) {
  const { language, teaching } = preferences;
  const shown = { teaching, caption: t("costing.lines"), language, t };
  if ("sourceType" in preview && preview.sourceType === "activityCosting")
    return run.sourceType === "activityCosting" ? (
      <PostingLines
        lines={preview.lines}
        origin={activityOrigin({ t })}
        activities={run.inputs.activities.map(({ name }) => name)}
        {...shown}
      />
    ) : null;
  if ("sourceType" in preview)
    return run.sourceType === "processCosting" ? (
      <PostingLines lines={preview.lines} origin={processOrigin({ t })} {...shown} />
    ) : null;
  return run.sourceType === "jobCosting" ? (
    <PostingLines
      lines={preview.lines}
      origin={jobOrigin({ figures: run.figures, language, t })}
      {...shown}
    />
  ) : null;
}

/** A refused reversal's sentence, or the failure and [Retry]. */
function Refusal({ error, t, onRetry }: { error: unknown; t: CostingText; onRetry: () => void }) {
  if (!error) return null;
  const refusal = refusalOfError(error);
  return (
    <MessageBar tone="danger" role="alert">
      <p>{t(refusal?.key ?? "master.error")}</p>
      {!refusal && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          {t("master.retry")}
        </button>
      )}
    </MessageBar>
  );
}

/**
 * §1, §4: reversal accounting date → preview (the lines with both sides swapped) → [Confirm
 * reversal] with its fingerprint. A preview belongs to its date: changing the date clears it.
 */
export function ReversalDialog({
  company,
  run,
  t,
  preferences,
  onClose,
  onDone,
}: {
  company: string;
  run: RunDetail;
  t: CostingText;
  preferences: Preferences;
  onClose: () => void;
  onDone: () => void;
}) {
  const dialog = useModalDialog(onClose);
  const [accountingDate, setAccountingDate] = useState(run.accountingDate);
  const preview = useMutation({
    mutationFn: (date: string): Promise<Asked> =>
      postReversalPreview(company, run.runId, date).then((result) => ({ date, preview: result })),
  });
  const confirm = useMutation({
    mutationFn: (fingerprint: string) =>
      postReversal(company, run.runId, accountingDate, fingerprint),
    onSuccess: onDone,
  });
  const shown = preview.data?.date === accountingDate ? preview.data.preview : null;
  const ask = () => {
    confirm.reset();
    preview.mutate(accountingDate);
  };
  const error = confirm.error ?? preview.error;
  return (
    <dialog aria-modal="true" aria-labelledby="costing-reversal-title" {...dialog}>
      <h2 id="costing-reversal-title">
        {t("costing.reversal.title", { sourceRef: run.sourceRef })}
      </h2>
      <div className="ui-field">
        <label htmlFor="costing-reversal-date">{t("costing.reversal.date")}</label>
        <input
          id="costing-reversal-date"
          type="date"
          required
          value={accountingDate}
          onChange={(event) => setAccountingDate(event.target.value)}
        />
      </div>
      {shown?.status === "ok" && (
        <ReversalLines run={run} preview={shown} t={t} preferences={preferences} />
      )}
      {shown?.status === "reversed" && (
        <MessageBar tone="info">{t("costing.error.already_reversed")}</MessageBar>
      )}
      <Refusal error={error} t={t} onRetry={ask} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("costing.close")}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={preview.isPending}
          onClick={ask}
        >
          {t("costing.preview")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={confirm.isPending || shown?.status !== "ok"}
          onClick={() => shown?.status === "ok" && confirm.mutate(shown.fingerprint)}
        >
          {t("costing.reversal.confirm")}
        </button>
      </div>
    </dialog>
  );
}
