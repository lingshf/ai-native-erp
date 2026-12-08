import {
  type CostingLineRole,
  costingRoles,
  processCostingRoles,
} from "@erp/core/contracts/costing-posting";
import { processCostingFields } from "@erp/core/contracts/process-costing";
import { jobCostingText } from "../management/job-costing-labels.ts";
import { JobCostingResult } from "../management/job-costing-result.tsx";
import { processCostingText } from "../management/process-costing-labels.ts";
import "../management/job-costing.css";
import type { Preferences } from "../ui/index.ts";
import type { RunDetail } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";
import { ActivityRun } from "./activity-run.tsx";
import { PostingLines, jobOrigin, processOrigin } from "./posting-lines.tsx";
import { ProcessSummary } from "./process-summary.tsx";

type Props = {
  run: RunDetail;
  names: ReadonlyMap<string, string>;
  t: CostingText;
  preferences: Preferences;
};

/** The run's role accounts, in its source type's order. */
function Accounts<Role extends CostingLineRole>({
  roles,
  accounts,
  t,
}: {
  roles: readonly Role[];
  accounts: Readonly<Record<Role, string>>;
  t: CostingText;
}) {
  return (
    <>
      <h3>{t("costing.accounts")}</h3>
      <dl>
        {roles.map((role) => (
          <div key={role}>
            <dt>{t(`costing.role.${role as CostingLineRole}`)}</dt>
            <dd>{accounts[role]}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** GL-COST-02 §1 detail: the method and the nine inputs as recorded, in MA-8's words. */
function ProcessInputs({
  run,
  t,
  language,
}: Pick<Props, "t"> & {
  run: Extract<RunDetail, { sourceType: "processCosting" }>;
  language: Preferences["language"];
}) {
  const fieldText = processCostingText(language);
  return (
    <dl>
      <div>
        <dt>{t("costing.method")}</dt>
        <dd>{t(`costing.method.${run.method}`)}</dd>
      </div>
      {processCostingFields.map((field) => (
        <div key={field}>
          <dt>{fieldText(`processCosting.field.${field}`)}</dt>
          <dd>{run.inputs[field]}</dd>
        </div>
      ))}
    </dl>
  );
}

/** §1 detail: the recorded inputs, accounts, summary and lines of each source type. */
export function RunBody({ run, names, t, preferences }: Props) {
  const { language, teaching } = preferences;
  const shown = { teaching, caption: t("costing.lines"), language, t };
  const named = <Line extends { account: string }>(lines: readonly Line[]) =>
    lines.map((line) => ({ ...line, name: names.get(line.account) }));
  if (run.sourceType === "processCosting")
    return (
      <>
        <h3>{t("costing.inputs")}</h3>
        <ProcessInputs run={run} t={t} language={language} />
        <Accounts roles={processCostingRoles} accounts={run.accounts} t={t} />
        <ProcessSummary method={run.method} figures={run.figures} {...shown} />
        <PostingLines lines={named(run.lines)} origin={processOrigin({ t })} {...shown} />
      </>
    );
  if (run.sourceType === "activityCosting")
    return <ActivityRun run={run} lines={named(run.lines)} {...shown} />;
  return (
    <>
      <h3>{t("costing.inputs")}</h3>
      <JobCostingResult
        inputs={run.inputs}
        result={run.figures}
        language={language}
        t={jobCostingText(language)}
      />
      <Accounts roles={costingRoles} accounts={run.accounts} t={t} />
      <PostingLines
        lines={named(run.lines)}
        origin={jobOrigin({ figures: run.figures, language, t })}
        {...shown}
      />
    </>
  );
}
