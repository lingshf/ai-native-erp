import type { BadDebtAllowanceInputs } from "@erp/core/contracts/bad-debt-allowance";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as ProcessCosting: the two preload lists match, which keeps the first screen
// within its FAMA-18 budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { BucketTable, ExistingField } from "./bad-debt-allowance-inputs.tsx";
import { type BadDebtAllowanceText, badDebtAllowanceText } from "./bad-debt-allowance-labels.ts";
import { BadDebtAllowanceResult } from "./bad-debt-allowance-result.tsx";
import { type BadDebtAllowanceState, useBadDebtAllowance } from "./use-bad-debt-allowance.ts";
import "./bad-debt-allowance.css";

/**
 * FAMA-18 (D944): the year-end allowance for doubtful accounts of FA-7 by the ageing method, a
 * teaching calculator. Calculated in the browser as the inputs are typed; nothing is read from or
 * written to the books.
 */
export default function BadDebtAllowance({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = badDebtAllowanceText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page bad-debt">
          <PageHeader
            title={t("badDebt.title")}
            description={t("badDebt.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("badDebt.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("badDebt.teachingTitle")}>
            {t("badDebt.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
/** The request takes mutable arrays; the page's state is read-only. */
const sentInputs = (inputs: BadDebtAllowanceInputs) => ({
  buckets: inputs.buckets.map((bucket) => ({ ...bucket })),
  existingAllowance: inputs.existingAllowance,
});

/** The ✦ button beside the results' heading; while an input is broken it is disabled and says why. */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: BadDebtAllowanceState;
  preferences: Preferences;
  t: BadDebtAllowanceText;
}) {
  const { language, teaching } = preferences;
  if (state.result)
    return (
      <InterpretButton
        key={`${company} ${JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "badDebtAllowance", inputs: sentInputs(state.inputs) },
        }}
        teaching={teaching}
        language={language}
        label={t("badDebt.explain")}
      />
    );
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="bad-debt-blocked"
      >
        ✦ {t("badDebt.explain")}
      </button>
      <span id="bad-debt-blocked" className="bad-debt-note">
        {t("badDebt.incomplete")} {t("badDebt.explainBlocked")}
      </span>
    </>
  );
}

/** D933 ② precedent: no Calculate button — the results follow the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = badDebtAllowanceText(language);
  const state = useBadDebtAllowance();
  return (
    <>
      <section className="card bad-debt-inputs" aria-labelledby="bad-debt-inputs">
        <h3 id="bad-debt-inputs">{t("badDebt.inputs")}</h3>
        <BucketTable state={state} t={t} />
        <ExistingField state={state} t={t} />
        <div className="ui-form-actions">
          <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
            {t("badDebt.sample")}
          </button>
        </div>
      </section>
      <section className="bad-debt-results" aria-labelledby="bad-debt-results">
        <div className="bad-debt-head">
          <h3 id="bad-debt-results">{t("badDebt.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <BadDebtAllowanceResult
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
