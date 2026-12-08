import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as DebtInvestment and LeaseLiability: the preload lists match, which keeps the
// first screen within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { FvociDebtInputsCard } from "./fvoci-debt-inputs.tsx";
import { type FvociDebtText, fvociDebtText } from "./fvoci-debt-labels.ts";
import { FvociDebtRefused, FvociDebtResult } from "./fvoci-debt-result.tsx";
import { type FvociDebtState, useFvociDebt } from "./use-fvoci-debt.ts";
import "./fvoci-debt.css";

/**
 * FAMA-34 (D1059): FA-16's debt investment at fair value through other comprehensive income — FIN-1's
 * amortised cost, the fair values and accumulated OCI to the disposal period, the disposal and the
 * journal preview. A teaching calculator: calculated in the browser as the inputs are typed; nothing
 * is read from or written to the books.
 */
export default function FvociDebt({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fvociDebtText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page fvoci-debt">
          <PageHeader
            title={t("fvociDebt.title")}
            description={t("fvociDebt.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("fvociDebt.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("fvociDebt.teachingTitle")}>
            {t("fvociDebt.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** The read-only ✦ beside the results heading; disabled, saying why, until the inputs are valid. */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: FvociDebtState;
  preferences: Preferences;
  t: FvociDebtText;
}) {
  const { language, teaching } = preferences;
  if (state.result)
    return (
      <InterpretButton
        key={`${company} ${JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "fvociDebt", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("fvociDebt.explain")}
      />
    );
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="fvoci-debt-blocked"
      >
        ✦ {t("fvociDebt.explain")}
      </button>
      <span id="fvoci-debt-blocked" className="fvoci-debt-note">
        {t("fvociDebt.incomplete")} {t("fvociDebt.explainBlocked")}
      </span>
    </>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fvociDebtText(language);
  const state = useFvociDebt();
  const { result } = state;
  return (
    <>
      <FvociDebtInputsCard state={state} language={language} t={t} />
      <section className="fvoci-debt-results" aria-labelledby="fvoci-debt-results">
        <div className="fvoci-debt-head">
          <h3 id="fvoci-debt-results">{t("fvociDebt.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {result?.status === "ok" && (
          <FvociDebtResult result={result} language={language} teaching={teaching} t={t} />
        )}
        {result?.status === "invalid" && (
          <FvociDebtRefused result={result} language={language} t={t} />
        )}
      </section>
    </>
  );
}
