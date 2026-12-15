import { type AccrualPreview, accrualKinds } from "@erp/core/contracts/accrual";
import { MessageBar } from "../../ui/components/message-bar.tsx";
import type { Preferences } from "../../ui/index.ts";
import type { WireIssue } from "../deferral-api.ts";
import { Radios } from "../schedule-fields.tsx";
import { type AccrualText, refusalText } from "./accrual-labels.ts";
import { AccrualError, EntryTable, TwoPeriodImpact } from "./accrual-shared.tsx";
import { type AccrualFieldName, type AccrualForm, useAccrualForm } from "./use-accrual-form.ts";

const textFields: readonly AccrualFieldName[] = [
  "name",
  "basis",
  "amount",
  "period",
  "balanceAccount",
  "plAccount",
];
const pathOf = (field: AccrualFieldName) => (field === "amount" ? "amountMinor" : field);
const fieldPaths = new Set<string>(["kind", ...textFields.map(pathOf)]);

const issueAt = (issues: readonly WireIssue[], path: string, t: AccrualText) => {
  const found = issues.find((issue) => issue.path === path);
  return found && refusalText(t, found.code);
};

/** A labelled text input; its refusal sits right below it. */
function AccrualInput({
  field,
  form,
  t,
}: {
  field: AccrualFieldName;
  form: AccrualForm;
  t: AccrualText;
}) {
  const id = `accrual-${field}`;
  const refusal = issueAt(form.issues, pathOf(field), t);
  return (
    <div className="ui-field">
      <label htmlFor={id}>{t(`accrual.field.${field}`)}</label>
      <input
        id={id}
        type="text"
        inputMode={field === "amount" ? "decimal" : undefined}
        value={form.fields[field]}
        aria-invalid={refusal ? true : undefined}
        aria-describedby={refusal ? `${id}-error` : undefined}
        onChange={(event) => form.setField(field, event.target.value)}
      />
      {refusal && (
        <p id={`${id}-error`} className="ui-error-text">
          {refusal}
        </p>
      )}
    </div>
  );
}

/** §9: A, then R on the paired path or the date R waits for, and [Confirm]. */
function PreviewBlock({
  form,
  preview,
  t,
  preferences,
}: {
  form: AccrualForm;
  preview: AccrualPreview;
  t: AccrualText;
  preferences: Preferences;
}) {
  const { language, teaching } = preferences;
  return (
    <section aria-label={t("accrual.preview")}>
      <EntryTable
        title={t("accrual.accrualEntry")}
        entry={preview.accrual}
        t={t}
        language={language}
      />
      {preview.reversal ? (
        <EntryTable
          title={t("accrual.reversalEntry")}
          entry={preview.reversal}
          t={t}
          language={language}
        />
      ) : (
        <p role="status">{t("accrual.reversalLater", { date: preview.reversalDate })}</p>
      )}
      {form.kind && (
        <TwoPeriodImpact
          kind={form.kind}
          amountMinor={form.request.amountMinor}
          accrualDate={preview.accrualDate}
          reversalDate={preview.reversalDate}
          teaching={teaching}
          t={t}
          language={language}
        />
      )}
      <button
        type="button"
        className="btn btn-primary"
        disabled={!form.canConfirm}
        onClick={() => form.confirm(preview.fingerprint)}
      >
        {t("accrual.confirm")}
      </button>
    </section>
  );
}

/** Issues that belong to no field (e.g. the company's currency), above the actions. */
function OtherIssues({ issues, t }: { issues: readonly WireIssue[]; t: AccrualText }) {
  const other = issues.filter((issue) => !fieldPaths.has(issue.path));
  if (!other.length) return null;
  return (
    <MessageBar tone="danger" role="alert">
      {other.map((issue) => (
        <p key={`${issue.path} ${issue.code}`}>{refusalText(t, issue.code)}</p>
      ))}
    </MessageBar>
  );
}

/** §9 [New accrual]: the fields, [Preview], then A (and R) and [Confirm]. */
export function AccrualFormPage({
  company,
  t,
  preferences,
}: {
  company: string;
  t: AccrualText;
  preferences: Preferences;
}) {
  const form = useAccrualForm(company);
  const { issues, result } = form;
  return (
    <section aria-labelledby="accrual-new">
      <h2 id="accrual-new">{t("accrual.new")}</h2>
      <Radios
        name="accrual-kind"
        legend={t("accrual.field.kind")}
        values={accrualKinds}
        checked={form.kind}
        label={(kind) => t(`accrual.kind.${kind}`)}
        refusal={issueAt(issues, "kind", t)}
        onChange={form.setKind}
      />
      {textFields.map((field) => (
        <AccrualInput key={field} field={field} form={form} t={t} />
      ))}
      <OtherIssues issues={issues} t={t} />
      <AccrualError error={form.failure} retry={form.retry} t={t} />
      {form.edited && <p role="status">{t("accrual.edited")}</p>}
      <button type="button" className="btn btn-secondary" disabled={form.busy} onClick={form.ask}>
        {t("accrual.preview")}
      </button>
      {result?.status === "ok" && (
        <PreviewBlock form={form} preview={result.preview} t={t} preferences={preferences} />
      )}
    </section>
  );
}
