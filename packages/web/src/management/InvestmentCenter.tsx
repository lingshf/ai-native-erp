import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as ProfitAppropriation: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { InvestmentCenterInputs } from "./investment-center-inputs.tsx";
import { type InvestmentCenterText, investmentCenterText } from "./investment-center-labels.ts";
import { InvestmentCenterResult } from "./investment-center-result.tsx";
import { type InvestmentCenterState, useInvestmentCenter } from "./use-investment-center.ts";
import "./investment-center.css";

/**
 * FAMA-26 (D1007): MA-13's investment centre — its ROI and residual income now, a proposed project,
 * and the two decisions, which may disagree. A teaching calculator: calculated in the browser as
 * the inputs are typed; nothing is read from or written to the books.
 */
export default function InvestmentCenter({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = investmentCenterText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page investment">
          <PageHeader
            title={t("center.title")}
            description={t("center.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("center.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("center.teachingTitle")}>
            {t("center.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
const centreFields = ["sales", "operatingIncome", "averageAssets", "requiredRate"] as const;

/** The read-only ✦ beside the results heading; while an input is broken it is disabled and says why. */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: InvestmentCenterState;
  preferences: Preferences;
  t: InvestmentCenterText;
}) {
  const { language, teaching } = preferences;
  if (state.result)
    return (
      <InterpretButton
        key={`${company} ${JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "investmentCenter", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("center.explain")}
      />
    );
  const centreEmpty = centreFields.some((field) => state.inputs[field] === "");
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="investment-blocked"
      >
        ✦ {t("center.explain")}
      </button>
      <span id="investment-blocked" className="investment-note">
        {centreEmpty && `${t("center.incomplete")} `}
        {t("center.explainBlocked")}
      </span>
    </>
  );
}

/** D933 ② precedent: no Calculate button — the figures follow the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = investmentCenterText(language);
  const state = useInvestmentCenter();
  return (
    <>
      <InvestmentCenterInputs state={state} t={t} />
      <section className="investment-results" aria-labelledby="investment-results">
        <div className="investment-head">
          <h3 id="investment-results">{t("center.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <InvestmentCenterResult
            inputs={state.inputs}
            result={state.result}
            projectBreaksEven={state.projectBreaksEven}
            language={language}
            teaching={teaching}
            t={t}
          />
        )}
      </section>
    </>
  );
}
