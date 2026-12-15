import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as EquityMethod: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { ConsolidationInputsCard } from "./consolidation-inputs.tsx";
import { type ConsolidationText, consolidationText } from "./consolidation-labels.ts";
import { ConsolidationResult } from "./consolidation-result.tsx";
import {
  type ConsolidationState,
  useConsolidationElimination,
} from "./use-consolidation-elimination.ts";
import "./consolidation.css";

/**
 * FAMA-31 (D1046): FA-13's consolidation worksheet for one parent and one wholly or partly owned
 * subsidiary in the year of acquisition — the adjustment to the equity method, the eliminations and
 * the consolidated net income. A teaching calculator: calculated in the browser as the inputs are
 * typed; nothing is read from or written to the books.
 */
export default function ConsolidationElimination({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = consolidationText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page consolidation">
          <PageHeader
            title={t("consolidation.title")}
            description={t("consolidation.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("consolidation.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("consolidation.teachingTitle")}>
            {t("consolidation.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: ConsolidationState, t: ConsolidationText) {
  if (state.result) return undefined;
  const why = state.rules.length
    ? t("consolidation.explainOutOfRange")
    : t("consolidation.incomplete");
  return `${why} ${t("consolidation.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; without figures it is blocked (D1110) and says why.
 * The blocked button has its own key, so an open panel closes when the figures go.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: ConsolidationState;
  preferences: Preferences;
  t: ConsolidationText;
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
          scope: { kind: "consolidationElimination", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("consolidation.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="consolidation-blocked" className="consolidation-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** Every whole-set rule the inputs break, in D1046's order; no figures are shown for them. */
function Rules({ state, t }: { state: ConsolidationState; t: ConsolidationText }) {
  return (
    <div className="consolidation-flag" role="status">
      <p>
        <span aria-hidden="true">⚑ </span>
        {t("consolidation.rulesTitle")}
      </p>
      <ul>
        {state.rules.map((code) => (
          <li key={code}>{t(`consolidation.rule.${code}`)}</li>
        ))}
      </ul>
    </div>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = consolidationText(language);
  const state = useConsolidationElimination();
  return (
    <>
      <ConsolidationInputsCard state={state} language={language} t={t} />
      <section className="consolidation-results" aria-labelledby="consolidation-results">
        <div className="consolidation-head">
          <h3 id="consolidation-results">{t("consolidation.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.rules.length > 0 && <Rules state={state} t={t} />}
        {state.result && (
          <ConsolidationResult
            cost={state.inputs.cost}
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
