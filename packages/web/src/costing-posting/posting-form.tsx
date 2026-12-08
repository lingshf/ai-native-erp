import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { JobCostingInputsCard } from "../management/job-costing-inputs.tsx";
import { jobCostingText } from "../management/job-costing-labels.ts";
import { JobCostingResult } from "../management/job-costing-result.tsx";
import "../management/job-costing.css";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { AccountFields, useCompanyAccounts } from "./account-fields.tsx";
import type { PreviewOk, Refusal } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";
import { PostingLines } from "./posting-lines.tsx";
import { type PostingForm, usePostingForm } from "./use-posting-form.ts";

type Shown = { t: CostingText; preferences: Preferences };
const fieldPaths = new Set(["accountingDate"]);
const beside = (refusal: Refusal) =>
  refusal.path.startsWith("accounts.") || fieldPaths.has(refusal.path);

/** §1 block 1: the fixed source type, the batch number and the accounting date. */
function SourceBlock({ form, t }: { form: PostingForm; t: CostingText }) {
  const dateRefusal = form.refusals.find((refusal) => refusal.path === "accountingDate");
  return (
    <fieldset className="costing-source">
      <legend>{t("costing.block.source")}</legend>
      <p>
        {t("costing.column.sourceType")}: {t("costing.sourceType.jobCosting")}
      </p>
      <div className="ui-field">
        <label htmlFor="costing-sourceRef">{t("costing.column.sourceRef")}</label>
        <input
          id="costing-sourceRef"
          required
          maxLength={40}
          aria-describedby="costing-sourceRef-hint"
          value={form.sourceRef}
          onChange={(event) => form.setSourceRef(event.target.value)}
        />
        <small id="costing-sourceRef-hint">{t("costing.sourceRefHint")}</small>
      </div>
      <div className="ui-field">
        <label htmlFor="costing-accountingDate">{t("costing.column.accountingDate")}</label>
        <input
          id="costing-accountingDate"
          type="date"
          required
          value={form.request.accountingDate}
          aria-invalid={dateRefusal !== undefined}
          aria-describedby={dateRefusal ? "costing-accountingDate-error" : undefined}
          onChange={(event) => form.setAccountingDate(event.target.value)}
        />
        {dateRefusal && (
          <p id="costing-accountingDate-error" className="ui-error-text">
            {t(dateRefusal.key)}
          </p>
        )}
      </div>
    </fieldset>
  );
}

/** §1 block 4: the job costing summary and the journal lines, with ✦ beside them. */
function PreviewBlock({
  company,
  form,
  preview,
  t,
  preferences,
}: Shown & { company: string; form: PostingForm; preview: PreviewOk }) {
  const { language, teaching } = preferences;
  const { existing } = preview;
  return (
    <section className="costing-preview" aria-labelledby="costing-preview">
      <div className="job-costing-head">
        <h3 id="costing-preview">{t("costing.block.preview")}</h3>
        <InterpretButton
          key={`${company} ${JSON.stringify(form.request)}`}
          target={{
            company,
            month: form.request.accountingDate.slice(0, 7),
            scope: { kind: "costingPosting", inputs: { ...form.request } },
          }}
          teaching={teaching}
          language={language}
          label={t("costing.explain")}
        />
      </div>
      {existing && (
        <MessageBar tone={existing.sameCommand ? "info" : "warning"}>
          {t(existing.sameCommand ? "costing.existing.same" : "costing.existing.other")}
        </MessageBar>
      )}
      <JobCostingResult
        inputs={form.request.inputs}
        result={preview.figures}
        language={language}
        t={jobCostingText(language)}
      />
      <PostingLines
        lines={preview.lines}
        figures={preview.figures}
        teaching={teaching}
        caption={t("costing.lines")}
        language={language}
        t={t}
      />
    </section>
  );
}

/** What is refused outside any field, or an unexplained failure with [Retry]. */
function Problems({ form, t }: { form: PostingForm; t: CostingText }) {
  const general = form.refusals.filter((refusal) => !beside(refusal));
  if (!general.length && !form.failure) return null;
  return (
    <MessageBar tone="danger" role="alert">
      {general.map((refusal) => (
        <p key={`${refusal.path} ${refusal.key}`}>{t(refusal.key)}</p>
      ))}
      {form.failure !== null && (
        <>
          <p>{t("master.error")}</p>
          <button type="button" className="btn btn-secondary" onClick={form.retry}>
            {t("master.retry")}
          </button>
        </>
      )}
    </MessageBar>
  );
}

/** §1: the new posting form; [Post] needs the preview of exactly what is on screen. */
export function PostingFormPage({ company, t, preferences }: Shown & { company: string }) {
  const form = usePostingForm(company);
  const options = useCompanyAccounts(company);
  const { preview } = form;
  return (
    <section className="costing-form" aria-label={t("costing.new")}>
      <SourceBlock form={form} t={t} />
      <JobCostingInputsCard state={form.job} t={jobCostingText(preferences.language)} />
      <AccountFields
        accounts={form.request.accounts}
        options={options}
        refusals={form.refusals}
        t={t}
        onChange={form.setAccount}
      />
      <Problems form={form} t={t} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" disabled={form.busy} onClick={form.ask}>
          {t("costing.preview")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={form.busy || !preview}
          aria-describedby={preview ? undefined : "costing-post-hint"}
          onClick={() => preview && form.post(preview.fingerprint)}
        >
          {t("costing.post")}
        </button>
        {!preview && <small id="costing-post-hint">{t("costing.previewFirst")}</small>}
      </div>
      {preview && (
        <PreviewBlock
          company={company}
          form={form}
          preview={preview}
          t={t}
          preferences={preferences}
        />
      )}
    </section>
  );
}
