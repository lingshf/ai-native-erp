import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as DebtInvestment and LeaseLiability: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { BondPayableInputsCard } from "./bond-payable-inputs.tsx";
import { type BondPayableText, bondPayableText } from "./bond-payable-labels.ts";
import { BondPayableRefused, BondPayableResult } from "./bond-payable-result.tsx";
import { type BondPayableState, useBondPayable } from "./use-bond-payable.ts";
import "./bond-payable.css";

/**
 * FAMA-37 (D1077): FA-19's convertible bond from the issuer's side — the split into liability and
 * equity, the amortisation to conversion and the conversion entry. A teaching calculator: calculated
 * in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function BondPayable({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = bondPayableText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page bond-payable">
          <PageHeader
            title={t("bondPayable.title")}
            description={t("bondPayable.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("bondPayable.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("bondPayable.teachingTitle")}>
            {t("bondPayable.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: BondPayableState, t: BondPayableText) {
  if (state.result) return undefined;
  const why = t(state.issues.size > 0 ? "bondPayable.fixFields" : "bondPayable.incomplete");
  return `${why} ${t("bondPayable.explainBlocked")}`;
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
  state: BondPayableState;
  preferences: Preferences;
  t: BondPayableText;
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
          scope: { kind: "bondPayable", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("bondPayable.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="bond-payable-blocked" className="bond-payable-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = bondPayableText(language);
  const state = useBondPayable();
  const { result } = state;
  return (
    <>
      <BondPayableInputsCard state={state} language={language} t={t} />
      <section className="bond-payable-results" aria-labelledby="bond-payable-results">
        <div className="bond-payable-head">
          <h3 id="bond-payable-results">{t("bondPayable.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {result?.status === "ok" && (
          <BondPayableResult result={result} language={language} teaching={teaching} t={t} />
        )}
        {result?.status === "invalid" && (
          <BondPayableRefused result={result} language={language} t={t} />
        )}
      </section>
    </>
  );
}
