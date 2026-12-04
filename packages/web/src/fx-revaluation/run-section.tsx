import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { refetchFirstPage } from "../fx/fx-api.ts";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { Field } from "./field.tsx";
import type { Money } from "./line-table.tsx";
import { type PreviewPage, PreviewResult } from "./preview-result.tsx";
import { type Scope, keys, postConfirm, postPreview, reasonOf } from "./revaluation-api.ts";
import { Outcome } from "./outcome.tsx";
import { Problem, fieldText } from "./revaluation-problem.tsx";
import { useAction } from "./use-action.ts";

export const scopes: readonly Scope[] = ["items", "cash", "gl"];
type Props = { t: FxRevaluationText; company: string; money: Money };

type Choice = { scope: Scope; date: string };

/** Scope and day (both in the address) and [Preview]. */
function RunControls({
  t,
  scope,
  date,
  busy,
  error,
  onChange,
  onPreview,
}: Choice & {
  t: FxRevaluationText;
  busy: boolean;
  error: unknown;
  onChange: (next: Choice) => void;
  onPreview: () => void;
}) {
  return (
    <div className="ui-form-grid">
      <Field id="fxr-run-scope" label={t("fx.scope")} error={null}>
        {(aria) => (
          <select
            {...aria}
            value={scope}
            onChange={(event) => onChange({ scope: event.target.value as Scope, date })}
          >
            {scopes.map((value) => (
              <option key={value} value={value}>
                {t(`fx.scope.${value}`)}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field
        id="fxr-run-revaluationDate"
        label={t("fx.revaluationDate")}
        error={fieldText(t, error, "revaluationDate")}
      >
        {(aria) => (
          <input
            {...aria}
            type="date"
            required
            value={date}
            onChange={(event) => onChange({ scope, date: event.target.value })}
          />
        )}
      </Field>
      <div className="ui-form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy || !date}
          onClick={onPreview}
        >
          {t("fx.preview")}
        </button>
      </div>
    </div>
  );
}

/** D821 11, 15, 16: scope and day, [Preview], then [Confirm revaluation]. */
export function RunSection({
  t,
  company,
  money,
  scope,
  date,
  onChange,
}: Props & Choice & { onChange: (next: Choice) => void }) {
  const client = useQueryClient();
  const [shown, setShown] = useState<(Choice & PreviewPage) | null>(null);
  const [confirmed, setConfirmed] = useState<string | null>(null);
  const { busy, failure, act, retry } = useAction();
  const page = shown?.scope === scope && shown.date === date ? shown : null;
  const preview = page?.preview ?? null;
  const input = { scope, revaluationDate: date };
  const runPreview = () =>
    act(
      () => postPreview(company, input),
      (next) => {
        setShown({ scope, date, preview: next, offset: 0 });
        setConfirmed(null);
      },
    );
  /** D828: a changed plan (FX_RATE_STALE) drops the pages; [Preview] starts again at page 1. */
  const nextPage = ({ preview: { fingerprint, objects }, offset }: PreviewPage, cursor: string) =>
    act(
      () => postPreview(company, { ...input, cursor, fingerprint }),
      (next) => setShown({ scope, date, preview: next, offset: offset + objects.length }),
      (error) => reasonOf(error) === "FX_RATE_STALE" && setShown(null),
    );
  const confirm = (fingerprint: string) =>
    act(
      () => postConfirm(company, { ...input, fingerprint }),
      (receipt) => {
        setShown(null);
        setConfirmed(receipt.runId);
        void refetchFirstPage(client, keys.runs(company));
      },
      (error) => reasonOf(error) === "FX_RATE_STALE" && setShown(null),
    );
  return (
    <section aria-labelledby="fxr-run">
      <h2 id="fxr-run">{t("fx.run")}</h2>
      <RunControls
        t={t}
        scope={scope}
        date={date}
        busy={busy}
        error={failure}
        onChange={onChange}
        onPreview={runPreview}
      />
      {page && (
        <PreviewResult
          t={t}
          company={company}
          money={money}
          scope={scope}
          busy={busy}
          page={page}
          onNext={(cursor) => nextPage(page, cursor)}
        />
      )}
      {preview && (
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || preview.empty}
          onClick={() => confirm(preview.fingerprint)}
        >
          {t("fx.confirm")}
        </button>
      )}
      <Problem
        t={t}
        error={failure}
        company={company}
        fields={["revaluationDate"]}
        onRetry={retry}
      />
      {confirmed && <Outcome text={t("fx.confirmed", { runId: confirmed })} />}
    </section>
  );
}
