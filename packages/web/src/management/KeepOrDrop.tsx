import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as MakeOrBuy: the preload lists match, which keeps the first screen within its
// budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { KeepOrDropInputs } from "./keep-or-drop-inputs.tsx";
import { type KeepOrDropText, keepOrDropText } from "./keep-or-drop-labels.ts";
import { KeepOrDropResult } from "./keep-or-drop-result.tsx";
import { type KeepOrDropState, useKeepOrDrop } from "./use-keep-or-drop.ts";
import "./keep-or-drop.css";

/**
 * FAMA-23 (D980): whether to keep or drop MA-11's loss-making product line, by segment margin. A
 * teaching calculator: calculated in the browser as the inputs are typed; nothing is read from or
 * written to the books.
 */
export default function KeepOrDrop({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = keepOrDropText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page keep-or-drop">
          <PageHeader
            title={t("keepOrDrop.title")}
            description={t("keepOrDrop.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("keepOrDrop.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("keepOrDrop.teachingTitle")}>
            {t("keepOrDrop.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: KeepOrDropState, t: KeepOrDropText) {
  return state.result
    ? undefined
    : `${t("keepOrDrop.incomplete")} ${t("keepOrDrop.explainBlocked")}`;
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
  state: KeepOrDropState;
  preferences: Preferences;
  t: KeepOrDropText;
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
          scope: { kind: "keepOrDrop", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("keepOrDrop.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="keep-or-drop-blocked" className="keep-or-drop-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the analysis follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = keepOrDropText(language);
  const state = useKeepOrDrop();
  return (
    <>
      <KeepOrDropInputs state={state} t={t} />
      <section className="keep-or-drop-results" aria-labelledby="keep-or-drop-results">
        <div className="keep-or-drop-head">
          <h3 id="keep-or-drop-results">{t("keepOrDrop.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <KeepOrDropResult result={state.result} language={language} teaching={teaching} t={t} />
        )}
      </section>
    </>
  );
}
