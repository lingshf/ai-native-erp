import {
  type DeferralSchedulePreview,
  type DeferralSourceQuota,
  deferralKinds,
  deferralMethods,
} from "@erp/core/contracts/deferral-schedule";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import type { Language } from "../ui/labels.ts";
import { type WireIssue, minorText, refusalOf } from "./deferral-api.ts";
import type { DeferralText } from "./deferral-labels.ts";
import { LoadFailed, RefusalBar } from "./deferral-shared.tsx";
import { MethodComparison } from "./method-comparison.tsx";
import { Radios, TextField } from "./schedule-fields.tsx";
import { type FieldName, type ScheduleForm, useScheduleForm } from "./use-schedule-form.ts";

type Shown = { t: DeferralText; language: Language };
const textFields: readonly FieldName[] = [
  "name",
  "amount",
  "startDate",
  "endDate",
  "balanceAccount",
  "plAccount",
  "sourceJournalId",
];
const quotaRows = [
  "netIncreaseMinor",
  "inheritedMinor",
  "quotaMinor",
  "usedMinor",
  "availableMinor",
] as const;
const pathOf = (field: FieldName) => (field === "amount" ? "totalMinor" : field);
const fieldPaths = new Set<string>(["kind", "method", ...textFields.map(pathOf)]);

const issueText = (t: DeferralText, issue: WireIssue) => {
  const { key, params } = refusalOf(issue.code);
  return t(key, params);
};
const issueAt = (issues: readonly WireIssue[], path: string, t: DeferralText) => {
  const found = issues.find((issue) => issue.path === path);
  return found && issueText(t, found);
};

/** §4: how much of the source journal is left for this schedule. */
function SourceQuota({ source, t, language }: Shown & { source: DeferralSourceQuota }) {
  return (
    <section aria-labelledby="deferral-source">
      <h3 id="deferral-source">{t("deferral.source.title")}</h3>
      <dl className="deferral-quota">
        {quotaRows.map((row) => (
          <div key={row}>
            <dt>{t(`deferral.source.${row}`)}</dt>
            <dd className="num">{minorText(source[row], language)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The previewed periods and [Confirm]; the comparison while teaching is on. */
function PreviewBlock({
  form,
  preview,
  t,
  preferences,
}: {
  form: ScheduleForm;
  preview: DeferralSchedulePreview;
  t: DeferralText;
  preferences: Preferences;
}) {
  const { language, teaching } = preferences;
  return (
    <section aria-labelledby="deferral-periods">
      <h3 id="deferral-periods">{t("deferral.periods")}</h3>
      <div className="grid-wrap">
        <table className="grid" aria-labelledby="deferral-periods">
          <thead>
            <tr>
              <th scope="col">{t("deferral.column.period")}</th>
              {form.method === "daily" && <th scope="col">{t("deferral.column.days")}</th>}
              <th scope="col">{t("deferral.column.amount")}</th>
            </tr>
          </thead>
          <tbody>
            {preview.periods.map(({ period, days, amountMinor }) => (
              <tr key={period}>
                <th scope="row">{period}</th>
                {form.method === "daily" && <td className="num">{days}</td>}
                <td className="num">{minorText(amountMinor, language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SourceQuota source={preview.source} t={t} language={language} />
      <MethodComparison {...preview} t={t} language={language} teaching={teaching} />
      <button
        type="button"
        className="btn btn-primary"
        disabled={form.busy}
        onClick={() => form.confirm(preview.fingerprint)}
      >
        {t("deferral.confirm")}
      </button>
    </section>
  );
}

/** Issues that belong to no field (e.g. the company's currency), above the actions. */
function OtherIssues({ issues, t }: { issues: readonly WireIssue[]; t: DeferralText }) {
  const other = issues.filter((issue) => !fieldPaths.has(issue.path));
  if (!other.length) return null;
  return (
    <MessageBar tone="danger" role="alert">
      {other.map((issue) => (
        <p key={`${issue.path} ${issue.code}`}>{issueText(t, issue)}</p>
      ))}
    </MessageBar>
  );
}

/** §11 [New schedule]: the fields, [Preview], then the periods and [Confirm]. */
export function ScheduleFormPage({
  company,
  t,
  preferences,
}: {
  company: string;
  t: DeferralText;
  preferences: Preferences;
}) {
  const form = useScheduleForm(company);
  const { issues, result } = form;
  return (
    <section aria-labelledby="deferral-new">
      <h2 id="deferral-new">{t("deferral.new")}</h2>
      <Radios
        name="deferral-kind"
        legend={t("deferral.field.kind")}
        values={deferralKinds}
        checked={form.kind}
        label={(kind) => t(`deferral.kind.${kind}`)}
        refusal={issueAt(issues, "kind", t)}
        onChange={form.setKind}
      />
      <Radios
        name="deferral-method"
        legend={t("deferral.field.method")}
        values={deferralMethods}
        checked={form.method}
        label={(method) => t(`deferral.method.${method}`)}
        refusal={issueAt(issues, "method", t)}
        onChange={form.setMethod}
      />
      {textFields.map((field) => (
        <TextField
          key={field}
          field={field}
          label={t(`deferral.field.${field === "amount" ? "totalMinor" : field}`)}
          value={form.fields[field]}
          refusal={issueAt(issues, pathOf(field), t)}
          onChange={(value) => form.setField(field, value)}
        />
      ))}
      <OtherIssues issues={issues} t={t} />
      {form.conflict && <RefusalBar {...form.conflict} t={t} />}
      {form.failure !== null && <LoadFailed t={t} retry={form.retry} />}
      {form.stalePreview && <p role="status">{t("deferral.previewAgain")}</p>}
      <button type="button" className="btn btn-secondary" disabled={form.busy} onClick={form.ask}>
        {t("deferral.preview")}
      </button>
      {result?.status === "ok" && (
        <PreviewBlock form={form} preview={result.preview} t={t} preferences={preferences} />
      )}
      {result?.status === "invalid" && result.source && (
        <SourceQuota source={result.source} t={t} language={preferences.language} />
      )}
    </section>
  );
}
