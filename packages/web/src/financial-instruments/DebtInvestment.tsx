import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as LeaseLiability: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { DebtInvestmentInputsCard } from "./debt-investment-inputs.tsx";
import { type DebtInvestmentText, debtInvestmentText } from "./debt-investment-labels.ts";
import { DebtInvestmentRefused, DebtInvestmentResult } from "./debt-investment-result.tsx";
import { type DebtInvestmentState, useDebtInvestment } from "./use-debt-investment.ts";
import "./debt-investment.css";

/**
 * FAMA-33 (D1055): FA-15's debt investment at amortised cost — the initial amount, the effective
 * rate, the full schedule and the journal preview. A teaching calculator: calculated in the browser
 * as the inputs are typed; nothing is read from or written to the books.
 */
export default function DebtInvestment({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = debtInvestmentText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page debt-investment">
          <PageHeader
            title={t("debtInvestment.title")}
            description={t("debtInvestment.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("debtInvestment.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("debtInvestment.teachingTitle")}>
            {t("debtInvestment.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: DebtInvestmentState, t: DebtInvestmentText) {
  return state.result
    ? undefined
    : `${t("debtInvestment.incomplete")} ${t("debtInvestment.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; while an input is broken it is blocked (D1110) and
 * says why. The blocked button has its own key, so an open panel closes when an input breaks.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: DebtInvestmentState;
  preferences: Preferences;
  t: DebtInvestmentText;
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
          scope: { kind: "debtInvestment", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("debtInvestment.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="debt-investment-blocked" className="debt-investment-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = debtInvestmentText(language);
  const state = useDebtInvestment();
  const { result } = state;
  return (
    <>
      <DebtInvestmentInputsCard state={state} language={language} t={t} />
      <section className="debt-investment-results" aria-labelledby="debt-investment-results">
        <div className="debt-investment-head">
          <h3 id="debt-investment-results">{t("debtInvestment.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {result?.status === "ok" && (
          <DebtInvestmentResult result={result} language={language} teaching={teaching} t={t} />
        )}
        {result?.status === "invalid" && (
          <DebtInvestmentRefused result={result} language={language} t={t} />
        )}
      </section>
    </>
  );
}
