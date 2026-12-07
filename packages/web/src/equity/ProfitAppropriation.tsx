import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as KeepOrDrop: the preload lists match, which keeps the first screen within its
// budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { ProfitAppropriationInputs } from "./profit-appropriation-inputs.tsx";
import {
  type ProfitAppropriationText,
  profitAppropriationText,
} from "./profit-appropriation-labels.ts";
import { ProfitAppropriationResult } from "./profit-appropriation-result.tsx";
import {
  type ProfitAppropriationState,
  useProfitAppropriation,
} from "./use-profit-appropriation.ts";
import "./profit-appropriation.css";

/**
 * FAMA-25 (D994): FA-10's profit appropriation — make good earlier losses, draw the surplus reserves,
 * declare dividends, and see what stays undistributed. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function ProfitAppropriation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = profitAppropriationText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page appropriation">
          <PageHeader
            title={t("appropriation.title")}
            description={t("appropriation.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("appropriation.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("appropriation.teachingTitle")}>
            {t("appropriation.teaching")}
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
  state: ProfitAppropriationState;
  preferences: Preferences;
  t: ProfitAppropriationText;
}) {
  const { language, teaching } = preferences;
  if (state.result)
    return (
      <InterpretButton
        key={`${company} ${JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "profitAppropriation", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("appropriation.explain")}
      />
    );
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="appropriation-blocked"
      >
        ✦ {t("appropriation.explain")}
      </button>
      <span id="appropriation-blocked" className="appropriation-note">
        {t("appropriation.incomplete")} {t("appropriation.explainBlocked")}
      </span>
    </>
  );
}

/** D933 ② precedent: no Calculate button — the steps follow the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = profitAppropriationText(language);
  const state = useProfitAppropriation();
  return (
    <>
      <ProfitAppropriationInputs state={state} t={t} />
      <section className="appropriation-results" aria-labelledby="appropriation-results">
        <div className="appropriation-head">
          <h3 id="appropriation-results">{t("appropriation.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <ProfitAppropriationResult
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
