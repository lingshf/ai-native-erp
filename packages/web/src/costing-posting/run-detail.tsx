import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useCompanyAccounts } from "./account-fields.tsx";
import { type RunDetail, costingKeys, fetchRun } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";
import { ReversalDialog } from "./reversal-dialog.tsx";
import { RunBody } from "./run-body.tsx";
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

/** §1 detail: journals, then inputs, accounts and recorded lines; [Reverse] while still posted. */
function RunView({ company, run, t, preferences }: Props & { run: RunDetail }) {
  const client = useQueryClient();
  const names = new Map(useCompanyAccounts(company).map((account) => [account.code, account.name]));
  const [reversing, setReversing] = useState(false);
  const done = () => {
    setReversing(false);
    void client.invalidateQueries({ queryKey: costingKeys.run(company, run.runId) });
    void client.invalidateQueries({ queryKey: costingKeys.runs(company) });
  };
  return (
    <section className="costing-run" aria-labelledby="costing-run">
      <div className="job-costing-head">
        <h2 id="costing-run">
          {t("costing.detail", { sourceRef: run.sourceRef, period: run.period })}
        </h2>
        <InterpretButton
          key={`${company} ${run.runId}`}
          target={{ company, month: run.period, scope: { kind: "costingRun", runId: run.runId } }}
          teaching={preferences.teaching}
          language={preferences.language}
          label={t("costing.explainRun")}
        />
      </div>
      <p>
        {t("costing.column.accountingDate")}: {run.accountingDate} · <RunStatus run={run} t={t} />
      </p>
      <Journals company={company} run={run} t={t} />
      <RunBody run={run} names={names} t={t} preferences={preferences} />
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
