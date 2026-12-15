import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as DeferredTax: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { EquityMethodInputsCard } from "./equity-method-inputs.tsx";
import { type EquityMethodText, equityMethodText } from "./equity-method-labels.ts";
import { EquityMethodResult, InitialMeasurement } from "./equity-method-result.tsx";
import { type EquityMethodState, useEquityMethod } from "./use-equity-method.ts";
import "./equity-method.css";

/**
 * FAMA-30 (D1042): FA-12's long-term equity investment under the equity method — the initial
 * measurement, the year's roll-forward of the carrying amount and its journal preview. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function EquityMethod({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = equityMethodText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page equity-method">
          <PageHeader
            title={t("equityMethod.title")}
            description={t("equityMethod.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("equityMethod.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("equityMethod.teachingTitle")}>
            {t("equityMethod.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: EquityMethodState, t: EquityMethodText) {
  if (state.result) return undefined;
  const why = state.outOfRange ? t("equityMethod.explainOutOfRange") : t("equityMethod.incomplete");
  return `${why} ${t("equityMethod.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading. It needs figures: while an input is broken, or the
 * set breaks the whole-set rule the server refuses (`negative_before_income`), it is blocked
 * (D1110) and says why. The blocked button has its own key, so an open panel closes then.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: EquityMethodState;
  preferences: Preferences;
  t: EquityMethodText;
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
          scope: { kind: "equityMethod", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("equityMethod.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="equity-method-blocked" className="equity-method-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = equityMethodText(language);
  const state = useEquityMethod();
  return (
    <>
      <EquityMethodInputsCard state={state} language={language} t={t} />
      <section className="equity-method-results" aria-labelledby="equity-method-results">
        <div className="equity-method-head">
          <h3 id="equity-method-results">{t("equityMethod.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.acquisition && (
          <InitialMeasurement
            cost={state.inputs.cost}
            acquisition={state.acquisition}
            language={language}
            t={t}
          />
        )}
        {state.outOfRange && (
          <p className="equity-method-flag" role="status">
            <span aria-hidden="true">⚑ </span>
            {t("equityMethod.outOfRange")}
          </p>
        )}
        {state.result && (
          <EquityMethodResult result={state.result} language={language} teaching={teaching} t={t} />
        )}
      </section>
    </>
  );
}
