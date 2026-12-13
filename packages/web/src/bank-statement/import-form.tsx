import {
  BANK_CSV_HEADER,
  BANK_STATEMENT_LINES_PAGE_SIZE,
} from "@erp/core/contracts/bank-statement";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { Preview, Refusal } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { LinesTable } from "./lines-table.tsx";
import { LoadFailed, Refusals, refusalText } from "./bank-shared.tsx";
import { type ImportForm, type TypedField, typedFields, useImportForm } from "./use-import-form.ts";

type Shown = { t: BankText; language: Language };
const inputTypes: Partial<Record<TypedField, string>> = { startDate: "date", endDate: "date" };
const hints: Partial<Record<TypedField, "bankStatement.numberHint" | "bankStatement.amountHint">> =
  {
    number: "bankStatement.numberHint",
    opening: "bankStatement.amountHint",
    closing: "bankStatement.amountHint",
  };
/** A refusal that sits beside its field rather than in the list above the actions. */
const shownFields: ReadonlySet<string> = new Set([...typedFields, "csv"]);
const besideField = ({ issue }: Refusal) =>
  issue.line === undefined && issue.field && shownFields.has(issue.field) ? issue.field : null;

/** One typed field with its hint and, after a preview, its refusals right below it. */
function Field({ field, form, t }: { field: TypedField; form: ImportForm; t: BankText }) {
  const id = `bank-${field}`;
  const refusals = form.refusals.filter((refusal) => besideField(refusal) === field);
  const hint = hints[field];
  const described = [hint && `${id}-hint`, refusals.length && `${id}-error`].filter(Boolean);
  return (
    <div className="ui-field">
      <label htmlFor={id}>{t(`bankStatement.field.${field}`)}</label>
      <input
        id={id}
        type={inputTypes[field] ?? "text"}
        required={field !== "replacesNumber"}
        maxLength={field === "number" || field === "replacesNumber" ? 40 : undefined}
        value={form.typed[field]}
        aria-invalid={refusals.length > 0}
        aria-describedby={described.join(" ") || undefined}
        onChange={(event) => form.setField(field, event.target.value)}
      />
      {hint && <small id={`${id}-hint`}>{t(hint)}</small>}
      {refusals.length > 0 && (
        <p id={`${id}-error`} className="ui-error-text">
          {refusals.map((refusal) => refusalText(t, refusal)).join(" ")}
        </p>
      )}
    </div>
  );
}

/** §3: the file is read as text into the same box a user may paste into. */
function CsvField({ form, t }: { form: ImportForm; t: BankText }) {
  const refusals = form.refusals.filter((refusal) => besideField(refusal) === "csv");
  return (
    <fieldset className="ui-field bank-csv">
      <legend>{t("bankStatement.field.csv")}</legend>
      <label htmlFor="bank-file">{t("bankStatement.field.file")}</label>
      <input
        id="bank-file"
        type="file"
        accept=".csv,text/csv"
        onChange={(event) => void event.target.files?.[0]?.text().then(form.setCsv)}
      />
      <label htmlFor="bank-csv">{t("bankStatement.field.csv")}</label>
      <textarea
        id="bank-csv"
        rows={8}
        spellCheck={false}
        value={form.csv}
        aria-invalid={refusals.length > 0}
        aria-describedby={refusals.length ? "bank-csv-hint bank-csv-error" : "bank-csv-hint"}
        onChange={(event) => form.setCsv(event.target.value)}
      />
      <small id="bank-csv-hint">{t("bankStatement.csvHint", { header: BANK_CSV_HEADER })}</small>
      {refusals.length > 0 && (
        <p id="bank-csv-error" className="ui-error-text">
          {refusals.map((refusal) => refusalText(t, refusal)).join(" ")}
        </p>
      )}
    </fieldset>
  );
}

/** §11 performance: the totals, and only the first 100 lines however many the file has. */
function PreviewBlock({ preview, t, language }: Shown & { preview: Preview }) {
  const shown = preview.lines.slice(0, BANK_STATEMENT_LINES_PAGE_SIZE);
  return (
    <section className="bank-preview" aria-labelledby="bank-preview">
      <h3 id="bank-preview">{t("bankStatement.preview")}</h3>
      {preview.status === "ok" && (
        <p>
          {t("bankStatement.summary", {
            count: preview.lineCount,
            deposits: decimalText(preview.deposits, language),
            withdrawals: decimalText(preview.withdrawals, language),
          })}
        </p>
      )}
      {shown.length < preview.lineCount && (
        <p>{t("bankStatement.firstLines", { shown: shown.length, count: preview.lineCount })}</p>
      )}
      {shown.length > 0 && (
        <LinesTable lines={shown} caption={t("bankStatement.lines")} t={t} language={language} />
      )}
    </section>
  );
}

/** §11: the six fields and the file → [Preview] → [Confirm import], which needs that preview. */
export function ImportFormPage({
  company,
  bankAccount,
  t,
  language,
}: Shown & { company: string; bankAccount: string }) {
  const form = useImportForm(company, bankAccount);
  const ready = form.preview?.status === "ok";
  const general = form.refusals.filter((refusal) => !besideField(refusal));
  return (
    <section className="bank-import" aria-label={t("bankStatement.import")}>
      {typedFields.map((field) => (
        <Field key={field} field={field} form={form} t={t} />
      ))}
      <CsvField form={form} t={t} />
      {general.length > 0 && (
        <>
          <p>{t("bankStatement.issues")}</p>
          <Refusals refusals={general} t={t} />
        </>
      )}
      {form.failed && <LoadFailed t={t} retry={form.retry} />}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" disabled={form.busy} onClick={form.ask}>
          {t("bankStatement.preview")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={form.busy || !ready}
          aria-describedby={ready ? undefined : "bank-confirm-hint"}
          onClick={form.post}
        >
          {t("bankStatement.confirm")}
        </button>
        {!ready && <small id="bank-confirm-hint">{t("bankStatement.previewFirst")}</small>}
      </div>
      {form.preview && <PreviewBlock preview={form.preview} t={t} language={language} />}
    </section>
  );
}
