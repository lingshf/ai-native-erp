import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as ProcessCosting: the two preload lists match, which keeps the first screen
// within its D949 budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { SpecialOrderInputs } from "./special-order-inputs.tsx";
import { type SpecialOrderText, specialOrderText } from "./special-order-labels.ts";
import { SpecialOrderResult } from "./special-order-result.tsx";
import { type SpecialOrderState, useSpecialOrder } from "./use-special-order.ts";
import "./special-order.css";

/**
 * FAMA-19 (D945): whether to accept the special order of MA-9, by incremental analysis. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function SpecialOrder({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = specialOrderText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page special-order">
          <PageHeader
            title={t("specialOrder.title")}
            description={t("specialOrder.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("specialOrder.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("specialOrder.teachingTitle")}>
            {t("specialOrder.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** The read-only ✦ beside the results heading; while an input is broken it is disabled and says why. */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: SpecialOrderState;
  preferences: Preferences;
  t: SpecialOrderText;
}) {
  const { language, teaching } = preferences;
  if (state.result)
    return (
      <InterpretButton
        key={`${company} ${JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "specialOrder", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("specialOrder.explain")}
      />
    );
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="special-order-blocked"
      >
        ✦ {t("specialOrder.explain")}
      </button>
      <span id="special-order-blocked" className="special-order-note">
        {t("specialOrder.incomplete")} {t("specialOrder.explainBlocked")}
      </span>
    </>
  );
}

/** D933 ② precedent: no Calculate button — the analysis follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = specialOrderText(language);
  const state = useSpecialOrder();
  return (
    <>
      <SpecialOrderInputs state={state} t={t} />
      <section className="special-order-results" aria-labelledby="special-order-results">
        <div className="special-order-head">
          <h3 id="special-order-results">{t("specialOrder.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <SpecialOrderResult result={state.result} language={language} teaching={teaching} t={t} />
        )}
      </section>
    </>
  );
}
