import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as TransferPricing: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { JobCostingPrinciples, ProcessComparison } from "./job-costing-compare.tsx";
import { JobCostingInputsCard } from "./job-costing-inputs.tsx";
import { type JobCostingText, jobCostingText } from "./job-costing-labels.ts";
import { JobCostingResult } from "./job-costing-result.tsx";
import { type JobCostingState, useJobCosting } from "./use-job-costing.ts";
import "./job-costing.css";

/**
 * FAMA-29 (D1031): MA-15's job order costing — the predetermined rate, each job's cost sheet,
 * where the cost goes, and the under- or over-applied overhead closed to cost of goods sold. A
 * teaching calculator: calculated in the browser as the inputs are typed; nothing is read from or
 * written to the books.
 */
export default function JobCosting({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = jobCostingText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page job-costing">
          <PageHeader
            title={t("jobCosting.title")}
            description={t("jobCosting.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("jobCosting.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("jobCosting.teachingTitle")}>
            {t("jobCosting.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: JobCostingState, t: JobCostingText) {
  return state.result
    ? undefined
    : `${t("jobCosting.incomplete")} ${t("jobCosting.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; until there is a result it is blocked (D1110) and
 * says why. The blocked button has its own key, so an open panel closes when an input breaks.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: JobCostingState;
  preferences: Preferences;
  t: JobCostingText;
}) {
  const { language, teaching } = preferences;
  const blocked = blockedReason(state, t);
  return (
    <>
      <InterpretButton
        key={`${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: {
            kind: "jobCosting",
            inputs: { ...state.inputs, jobs: state.inputs.jobs.map((job) => ({ ...job })) },
          },
        }}
        teaching={teaching}
        language={language}
        label={t("jobCosting.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="job-costing-blocked" className="job-costing-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = jobCostingText(language);
  const state = useJobCosting();
  return (
    <>
      <JobCostingInputsCard state={state} t={t} />
      <section className="job-costing-results" aria-labelledby="job-costing-results">
        <div className="job-costing-head">
          <h3 id="job-costing-results">{t("jobCosting.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <JobCostingResult inputs={state.inputs} result={state.result} language={language} t={t} />
        )}
        <ProcessComparison t={t} />
        {teaching && <JobCostingPrinciples t={t} />}
      </section>
    </>
  );
}
