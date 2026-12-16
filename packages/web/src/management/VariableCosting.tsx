import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as JobCosting: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { VariableCostingInputsCard } from "./variable-costing-inputs.tsx";
import { type VariableCostingText, variableCostingText } from "./variable-costing-labels.ts";
import { VariableCostingResult } from "./variable-costing-result.tsx";
import { useVariableCosting, type VariableCostingState } from "./use-variable-costing.ts";
import "./variable-costing.css";

/**
 * FAMA-39 (D1090): MA-16's variable and absorption costing income statements side by side and
 * where their difference comes from. A teaching calculator: calculated in the browser as the
 * inputs are typed; nothing is read from or written to the books.
 */
export default function VariableCosting({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = variableCostingText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page variable-costing">
          <PageHeader
            title={t("variableCosting.title")}
            description={t("variableCosting.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("variableCosting.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("variableCosting.teachingTitle")}>
            {t("variableCosting.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

type ExplainProps = {
  company: string;
  state: VariableCostingState;
  preferences: Preferences;
  t: VariableCostingText;
};

/**
 * Why the ✦ cannot open, shown beside it and as its description: a field out of range, or one not
 * filled in yet. Undefined once there is a result.
 */
function blockedReason(state: VariableCostingState, t: VariableCostingText) {
  if (state.result) return undefined;
  const why = state.issues.size > 0 ? "variableCosting.fixFields" : "variableCosting.incomplete";
  return `${t(why)} ${t("variableCosting.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; until the inputs are valid it is blocked (D1110)
 * and says why. The blocked button has its own key, so an open panel closes when an input breaks.
 * Pressing it records the inputs so the page can say when the results have moved on (D1090).
 */
function ExplainButton({ company, state, preferences, t }: ExplainProps) {
  if (state.result)
    return <ReadyExplain company={company} state={state} preferences={preferences} t={t} />;
  const { language, teaching } = preferences;
  const blocked = blockedReason(state, t);
  return (
    <>
      <InterpretButton
        key={`${company} blocked`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "variableCosting", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("variableCosting.explain")}
        blocked={blocked}
      />
      <span id="variable-costing-blocked" className="variable-costing-note">
        {blocked}
      </span>
    </>
  );
}

/**
 * The enabled ✦; blocked while the panel's answer is pending (task state table: 解读中), so it
 * cannot close the panel mid-request. `blocked` keeps it focusable, as Esc in the panel returns
 * focus to it; its title repeats the button's own words (D1122 ③, V2). A remount for new inputs
 * reports the panel closed, which lifts the block.
 */
function ReadyExplain({ company, state, preferences, t }: ExplainProps) {
  const { language, teaching } = preferences;
  const [pending, setPending] = useState(false);
  return (
    <span className="variable-costing-explain">
      <InterpretButton
        key={`${company} ${state.key}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "variableCosting", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("variableCosting.explain")}
        onToggle={state.markExplained}
        onPanel={(panel) => setPending(panel.pending)}
        blocked={pending ? t("variableCosting.explain") : undefined}
      />
    </span>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = variableCostingText(language);
  const state = useVariableCosting();
  return (
    <>
      <VariableCostingInputsCard state={state} language={language} t={t} />
      <section className="variable-costing-results" aria-labelledby="variable-costing-results">
        <div className="variable-costing-head">
          <h3 id="variable-costing-results">{t("variableCosting.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        <p className="variable-costing-note">{t("variableCosting.privacy")}</p>
        <div role="status" className="variable-costing-stale">
          {state.stale ? t("variableCosting.stale") : ""}
        </div>
        {state.result && (
          <VariableCostingResult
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
