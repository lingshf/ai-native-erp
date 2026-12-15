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

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: ExpectedCreditLossState, t: ExpectedCreditLossText) {
  if (state.result) return undefined;
  const why = t(
    state.issues.size ? "expectedCreditLoss.fixFields" : "expectedCreditLoss.incomplete",
  );
  return `${why} ${t("expectedCreditLoss.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; while a field has a problem it is blocked (D1110) and
 * says why. The blocked button has its own key, so an open panel closes when a field breaks.
 */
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
  const blocked = blockedReason(state, t);
  return (
    <>
      <InterpretButton
        key={`${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "expectedCreditLoss", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("expectedCreditLoss.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="expected-credit-loss-blocked" className="expected-credit-loss-note">
          {blocked}
        </span>
      )}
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
