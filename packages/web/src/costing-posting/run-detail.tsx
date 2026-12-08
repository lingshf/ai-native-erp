import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { costingRoles } from "@erp/core/contracts/costing-posting";
import { jobCostingText } from "../management/job-costing-labels.ts";
import { JobCostingResult } from "../management/job-costing-result.tsx";
import "../management/job-costing.css";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useCompanyAccounts } from "./account-fields.tsx";
import { type RunDetail, costingKeys, fetchRun } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";
import { PostingLines } from "./posting-lines.tsx";
import { ReversalDialog } from "./reversal-dialog.tsx";
import { RunStatus, journalLink } from "./run-list.tsx";

type Props = { company: string; t: CostingText; preferences: Preferences };

/** The posting journal and, once reversed, the reversal journal, each opening the journal detail. */
function Journals({ company, run, t }: Omit<Props, "preferences"> & { run: RunDetail }) {
  const journals = [
    ["costing.journal.posting", run.postingJournalId],
    ["costing.journal.reversal", run.reversalJournalId],
  ] as const;
  return (
    <section aria-labelledby="costing-journals">
      <h3 id="costing-journals">{t("costing.journals")}</h3>
      <dl>
        {journals.map(([key, id]) =>
          id ? (
            <div key={key}>
              <dt>{t(key)}</dt>
              <dd>
                <Link to={journalLink(company, id)}>{id}</Link>
              </dd>
            </div>
          ) : null,
        )}
      </dl>
    </section>
  );
}

/** §1 detail: inputs, accounts, recorded lines and journals; [Reverse] while still posted. */
function RunView({ company, run, t, preferences }: Props & { run: RunDetail }) {
  const { language, teaching } = preferences;
  const client = useQueryClient();
  const names = new Map(useCompanyAccounts(company).map((account) => [account.code, account.name]));
  const [reversing, setReversing] = useState(false);
  const done = () => {
    setReversing(false);
    void client.invalidateQueries({ queryKey: costingKeys.run(company, run.runId) });
    void client.invalidateQueries({ queryKey: costingKeys.runs(company) });
  };
  return (
    <section aria-labelledby="costing-run">
      <h2 id="costing-run">
        {t("costing.detail", { sourceRef: run.sourceRef, period: run.period })}
      </h2>
      <p>
        {t("costing.column.accountingDate")}: {run.accountingDate} · <RunStatus run={run} t={t} />
      </p>
      <Journals company={company} run={run} t={t} />
      <h3>{t("costing.inputs")}</h3>
      <JobCostingResult
        inputs={run.inputs}
        result={run.figures}
        language={language}
        t={jobCostingText(language)}
      />
      <h3>{t("costing.accounts")}</h3>
      <dl>
        {costingRoles.map((role) => (
          <div key={role}>
            <dt>{t(`costing.role.${role}`)}</dt>
            <dd>{run.accounts[role]}</dd>
          </div>
        ))}
      </dl>
      <PostingLines
        lines={run.lines.map((line) => ({ ...line, name: names.get(line.account) }))}
        figures={run.figures}
        teaching={teaching}
        caption={t("costing.lines")}
        language={language}
        t={t}
      />
      {run.reversalJournalId === null && (
        <button type="button" className="btn btn-secondary" onClick={() => setReversing(true)}>
          {t("costing.reverse")}
        </button>
      )}
      {reversing && (
        <ReversalDialog
          company={company}
          run={run}
          t={t}
          preferences={preferences}
          onClose={() => setReversing(false)}
          onDone={done}
        />
      )}
    </section>
  );
}

/** One run read by id; a failed read offers [Retry]. */
export function RunDetailPage({ runId, ...props }: Props & { runId: string }) {
  const { company, t } = props;
  const run = useQuery({
    queryKey: costingKeys.run(company, runId),
    queryFn: ({ signal }) => fetchRun(company, runId, signal),
  });
  if (run.isPending) return <p role="status">{t("master.loading")}</p>;
  if (run.isError)
    return (
      <MessageBar tone="danger" role="alert">
        <p>{t("master.error")}</p>
        <button type="button" className="btn btn-secondary" onClick={() => void run.refetch()}>
          {t("master.retry")}
        </button>
      </MessageBar>
    );
  return <RunView run={run.data} {...props} />;
}
