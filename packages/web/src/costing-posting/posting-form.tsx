import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Imported before the job-costing modules so the shared chunk keeps its base name (D1036).
import { JobInputsBlock, MethodBlock, ProcessInputsBlock, SourceBlock } from "./source-blocks.tsx";
import { jobCostingText } from "../management/job-costing-labels.ts";
import { JobCostingResult } from "../management/job-costing-result.tsx";
import "../management/job-costing.css";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { costingRoles, processCostingRoles } from "@erp/core/contracts/costing-posting";
import { AccountFields, useCompanyAccounts } from "./account-fields.tsx";
import type { PreviewOk, Refusal } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";
import { PostingLines, jobOrigin, processOrigin } from "./posting-lines.tsx";
import { ProcessSummary } from "./process-summary.tsx";
import { type PostingForm, usePostingForm } from "./use-posting-form.ts";

type Shown = { t: CostingText; preferences: Preferences };
type Request = NonNullable<PostingForm["request"]>;
const fieldPaths = new Set(["accountingDate", "method"]);
const beside = (refusal: Refusal) =>
  refusal.path.startsWith("accounts.") || fieldPaths.has(refusal.path);

/** The previewed figures and journal lines of either source type. */
function PreviewBody({
  request,
  preview,
  t,
  preferences,
}: Shown & { request: Request; preview: PreviewOk }) {
  const { language, teaching } = preferences;
  const shown = { teaching, caption: t("costing.lines"), language, t };
  if ("sourceType" in preview)
    return (
      <>
        <ProcessSummary method={preview.method} figures={preview.figures} {...shown} />
        <PostingLines lines={preview.lines} origin={processOrigin({ t })} {...shown} />
      </>
    );
  if (request.sourceType !== "jobCosting") return null;
  return (
    <>
      <JobCostingResult
        inputs={request.inputs}
        result={preview.figures}
        language={language}
        t={jobCostingText(language)}
      />
      <PostingLines
        lines={preview.lines}
        origin={jobOrigin({ figures: preview.figures, language, t })}
        {...shown}
      />
    </>
  );
}

/** §1 block 4: the summary and the journal lines, with ✦ beside them. */
function PreviewBlock({
  company,
  request,
  preview,
  t,
  preferences,
}: Shown & { company: string; request: Request; preview: PreviewOk }) {
  const { existing } = preview;
  return (
    <section className="costing-preview" aria-labelledby="costing-preview">
      <div className="job-costing-head">
        <h3 id="costing-preview">{t("costing.block.preview")}</h3>
        <InterpretButton
          key={`${company} ${JSON.stringify(request)}`}
          target={{
            company,
            month: request.accountingDate.slice(0, 7),
            scope: { kind: "costingPosting", inputs: { ...request } },
          }}
          teaching={preferences.teaching}
          language={preferences.language}
          label={t("costing.explain")}
        />
      </div>
      {existing && (
        <MessageBar tone={existing.sameCommand ? "info" : "warning"}>
          {t(existing.sameCommand ? "costing.existing.same" : "costing.existing.other")}
        </MessageBar>
      )}
      <PreviewBody request={request} preview={preview} t={t} preferences={preferences} />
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
  const { preview, request } = form;
  const process = form.sourceType === "processCosting";
  const methodMissing = process && form.method === null;
  return (
    <section className="costing-form" aria-label={t("costing.new")}>
      <SourceBlock form={form} t={t} />
      {process ? (
        <>
          <ProcessInputsBlock language={preferences.language} onInputs={form.setSource} />
          <MethodBlock form={form} t={t} />
        </>
      ) : (
        <JobInputsBlock language={preferences.language} onInputs={form.setSource} />
      )}
      <AccountFields
        roles={process ? processCostingRoles : costingRoles}
        accounts={form.accounts}
        options={options}
        refusals={form.refusals}
        t={t}
        onChange={form.setAccount}
      />
      <Problems form={form} t={t} />
      <div className="ui-form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={form.busy || !request}
          aria-describedby={methodMissing ? "costing-method-hint" : undefined}
          onClick={form.ask}
        >
          {t("costing.preview")}
        </button>
        {methodMissing && <small id="costing-method-hint">{t("costing.methodFirst")}</small>}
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
      {preview && request && (
        <PreviewBlock
          company={company}
          request={request}
          preview={preview}
          t={t}
          preferences={preferences}
        />
      )}
    </section>
  );
}
