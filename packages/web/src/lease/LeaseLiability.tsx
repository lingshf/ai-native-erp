import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as EquityMethod: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { LeaseLiabilityInputsCard } from "./lease-liability-inputs.tsx";
import { type LeaseLiabilityText, leaseLiabilityText } from "./lease-liability-labels.ts";
import { LeaseLiabilityResult } from "./lease-liability-result.tsx";
import { type LeaseLiabilityState, useLeaseLiability } from "./use-lease-liability.ts";
import "./lease-liability.css";

/**
 * FAMA-32 (D1047): FA-14's lessee lease — the liability at the present value of the unpaid
 * payments, the right-of-use asset, the full schedule and the journal preview. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function LeaseLiability({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = leaseLiabilityText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page lease-liability">
          <PageHeader
            title={t("leaseLiability.title")}
            description={t("leaseLiability.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("leaseLiability.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("leaseLiability.teachingTitle")}>
            {t("leaseLiability.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** The read-only ✦ beside the results heading; disabled, saying why, until there is a result. */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: LeaseLiabilityState;
  preferences: Preferences;
  t: LeaseLiabilityText;
}) {
  const { language, teaching } = preferences;
  if (state.result)
    return (
      <InterpretButton
        key={`${company} ${JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "leaseLiability", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("leaseLiability.explain")}
      />
    );
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="lease-liability-blocked"
      >
        ✦ {t("leaseLiability.explain")}
      </button>
      <span id="lease-liability-blocked" className="lease-liability-note">
        {t("leaseLiability.incomplete")} {t("leaseLiability.explainBlocked")}
      </span>
    </>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = leaseLiabilityText(language);
  const state = useLeaseLiability();
  return (
    <>
      <LeaseLiabilityInputsCard state={state} language={language} t={t} />
      <section className="lease-liability-results" aria-labelledby="lease-liability-results">
        <div className="lease-liability-head">
          <h3 id="lease-liability-results">{t("leaseLiability.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <LeaseLiabilityResult
            result={state.result}
            timing={state.inputs.timing}
            initialDirectCosts={state.inputs.initialDirectCosts}
            language={language}
            teaching={teaching}
            t={t}
          />
        )}
      </section>
    </>
  );
}
