import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Imported before the job-costing modules so the shared chunk keeps its base name (D1036).
import { JobInputsBlock, MethodBlock, ProcessInputsBlock, SourceBlock } from "./source-blocks.tsx";
import { jobCostingText } from "../management/job-costing-labels.ts";
import { JobCostingResult } from "../management/job-costing-result.tsx";
import "../management/job-costing.css";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import {
  activityCostingPostingRoles,
  costingRoles,
  processCostingRoles,
} from "@erp/core/contracts/costing-posting";
import type { AccountDto } from "@erp/core/contracts/master-data";
import { AccountFields, useCompanyAccounts } from "./account-fields.tsx";
import { ActivityInputsBlock } from "./activity-blocks.tsx";
import { ActivitySummary } from "./activity-summary.tsx";
import type { PreviewOk, Refusal } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";
import { ActivityGlCheckTable, ProcessGlCheckTable } from "./gl-check-tables.tsx";
import { JobGlCheckTables } from "./job-gl-check-tables.tsx";
import { PostingLines, activityOrigin, jobOrigin, processOrigin } from "./posting-lines.tsx";
import { ProcessSummary } from "./process-summary.tsx";
import { type PostingForm, usePostingForm } from "./use-posting-form.ts";

type Shown = { t: CostingText; preferences: Preferences };
type Request = NonNullable<PostingForm["request"]>;
const activityWip = activityCostingPostingRoles.slice(0, 1);
const fieldPaths = new Set(["accountingDate", "method"]);
const beside = (refusal: Refusal) =>
  (refusal.path.startsWith("accounts.") && refusal.path !== "accounts.pools") ||
  fieldPaths.has(refusal.path);
const activityNames = (request: Request) =>
  request.sourceType === "activityCosting"
    ? request.inputs.activities.map(({ name }) => name.trim())
    : [];

/** The previewed figures and journal lines of either source type. */
function PreviewBody({
  request,
  preview,
  t,
  preferences,
}: Shown & { request: Request; preview: PreviewOk }) {
  const { language, teaching } = preferences;
  const checked = { teaching, language, t };
  // §4: a preview with `existing` never shows the check, even if one arrived.
  const fresh = !preview.existing;
  const shown = { ...checked, caption: t("costing.lines") };
  if ("sourceType" in preview && preview.sourceType === "activityCosting")
    return (
      <>
        <ActivitySummary figures={preview.figures} {...shown} />
        {fresh && preview.glCheck && <ActivityGlCheckTable check={preview.glCheck} {...checked} />}
        <PostingLines
          lines={preview.lines}
          origin={activityOrigin({ t })}
          activities={activityNames(request)}
          {...shown}
        />
      </>
    );
  if ("sourceType" in preview)
    return (
      <>
        <ProcessSummary method={preview.method} figures={preview.figures} {...shown} />
        {fresh && preview.glCheck && <ProcessGlCheckTable check={preview.glCheck} {...checked} />}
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
      {fresh && preview.glCheck && <JobGlCheckTables check={preview.glCheck} {...checked} />}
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

/** §1 block 2: the chosen source type's inputs (and, for process costing, its method). */
function InputsBlock({
  form,
  t,
  language,
  options,
}: Pick<Shown, "t"> & {
  form: PostingForm;
  language: Preferences["language"];
  options: readonly AccountDto[];
}) {
  if (form.sourceType === "processCosting")
    return (
      <>
        <ProcessInputsBlock language={language} onInputs={form.setSource} />
        <MethodBlock form={form} t={t} />
      </>
    );
  if (form.sourceType === "activityCosting")
    return (
      <ActivityInputsBlock
        language={language}
        choice={{
          pools: form.pools,
          options,
          refusals: form.refusals,
          costing: t,
          onPool: form.setPool,
        }}
        onInputs={form.setSource}
        onRemoveActivity={form.removePool}
        onClearPools={form.clearPools}
      />
    );
  return <JobInputsBlock language={language} onInputs={form.setSource} />;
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
  const activity = form.sourceType === "activityCosting";
  const methodMissing = process && form.method === null;
  const roles = process ? processCostingRoles : activity ? activityWip : costingRoles;
  return (
    <section className="costing-form" aria-label={t("costing.new")}>
      <SourceBlock form={form} t={t} />
      <InputsBlock form={form} t={t} language={preferences.language} options={options} />
      <AccountFields
        roles={roles}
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
