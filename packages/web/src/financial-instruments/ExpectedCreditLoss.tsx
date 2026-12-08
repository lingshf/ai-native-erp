import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as DebtInvestment and FvociDebt: the preload lists match, which keeps the first
// screen within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { ExpectedCreditLossInputsCard } from "./expected-credit-loss-inputs.tsx";
import {
  type ExpectedCreditLossText,
  expectedCreditLossText,
} from "./expected-credit-loss-labels.ts";
import {
  ExpectedCreditLossRefused,
  ExpectedCreditLossResult,
} from "./expected-credit-loss-result.tsx";
import { type ExpectedCreditLossState, useExpectedCreditLoss } from "./use-expected-credit-loss.ts";
import "./expected-credit-loss.css";

/**
 * FAMA-36 (D1070): FA-18's three-stage expected credit loss impairment of FA-15's debt investment —
 * the interest basis each period follows the stage before, the shortfall unwinds into the loss
 * allowance, and the impairment is what the allowance's change leaves. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function ExpectedCreditLoss({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = expectedCreditLossText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page expected-credit-loss">
          <PageHeader
            title={t("expectedCreditLoss.title")}
            description={t("expectedCreditLoss.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("expectedCreditLoss.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("expectedCreditLoss.teachingTitle")}>
            {t("expectedCreditLoss.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** The read-only ✦ beside the results heading; disabled, saying why, while a field has a problem. */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: ExpectedCreditLossState;
  preferences: Preferences;
  t: ExpectedCreditLossText;
}) {
  const { language, teaching } = preferences;
  if (state.result)
    return (
      <InterpretButton
        key={`${company} ${JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "expectedCreditLoss", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("expectedCreditLoss.explain")}
      />
    );
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="expected-credit-loss-blocked"
      >
        ✦ {t("expectedCreditLoss.explain")}
      </button>
      <span id="expected-credit-loss-blocked" className="expected-credit-loss-note">
        {t(state.issues.size ? "expectedCreditLoss.fixFields" : "expectedCreditLoss.incomplete")}{" "}
        {t("expectedCreditLoss.explainBlocked")}
      </span>
    </>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = expectedCreditLossText(language);
  const state = useExpectedCreditLoss();
  const { result } = state;
  return (
    <>
      <ExpectedCreditLossInputsCard state={state} language={language} t={t} />
      <section
        className="expected-credit-loss-results"
        aria-labelledby="expected-credit-loss-results"
      >
        <div className="expected-credit-loss-head">
          <h3 id="expected-credit-loss-results">{t("expectedCreditLoss.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {result?.status === "ok" && (
          <ExpectedCreditLossResult result={result} language={language} teaching={teaching} t={t} />
        )}
        {result?.status === "invalid" && <ExpectedCreditLossRefused result={result} t={t} />}
      </section>
    </>
  );
}
