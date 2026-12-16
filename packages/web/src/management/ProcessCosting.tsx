import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { ProcessCostingInputs } from "./process-costing-inputs.tsx";
import { type ProcessCostingText, processCostingText } from "./process-costing-labels.ts";
import { ProcessCostingResult } from "./process-costing-result.tsx";
import { type ProcessCostingState, useProcessCosting } from "./use-process-costing.ts";
import "./process-costing.css";

/**
 * FAMA-17 (D937): process costing of MA-8 — equivalent units by the weighted-average and FIFO
 * methods, side by side. A teaching calculator: calculated in the browser as the inputs are typed;
 * nothing is read from or written to the books.
 */
export function ProcessCosting({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = processCostingText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page process-costing">
          <PageHeader
            title={t("processCosting.title")}
            description={t("processCosting.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("processCosting.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("processCosting.teachingTitle")}>
            {t("processCosting.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: ProcessCostingState, t: ProcessCostingText) {
  return state.result
    ? undefined
    : `${t("processCosting.incomplete")} ${t("processCosting.explainBlocked")}`;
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
  state: ProcessCostingState;
  preferences: Preferences;
  t: ProcessCostingText;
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
          scope: { kind: "processCosting", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("processCosting.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="process-costing-blocked" className="process-costing-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the comparison follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = processCostingText(language);
  const state = useProcessCosting();
  return (
    <>
      <ProcessCostingInputs state={state} t={t} />
      <section className="process-costing-results" aria-labelledby="process-costing-results">
        <div className="process-costing-head">
          <h3 id="process-costing-results">{t("processCosting.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <ProcessCostingResult
            result={state.result}
            language={language}
            teaching={teaching}
            t={t}
          />
        )}
      </section>
    </>
  );
}
