import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as ProfitAppropriation: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { DeferredTaxInputsCard } from "./deferred-tax-inputs.tsx";
import { type DeferredTaxText, deferredTaxText } from "./deferred-tax-labels.ts";
import { DeferredTaxResult } from "./deferred-tax-result.tsx";
import { type DeferredTaxState, useDeferredTax } from "./use-deferred-tax.ts";
import "./deferred-tax.css";

/**
 * FAMA-28 (D1025): FA-11's income tax expense — taxable income from profit before tax, the deferred
 * tax from each item's temporary difference, and the journal they make. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function DeferredTax({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = deferredTaxText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page deferred-tax">
          <PageHeader
            title={t("deferredTax.title")}
            description={t("deferredTax.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("deferredTax.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("deferredTax.teachingTitle")}>
            {t("deferredTax.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/**
 * The read-only ✦ beside the results heading. It needs figures: while an input is broken, or the
 * taxable income is a loss the server refuses (`tax_loss`), it is disabled and says why.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: DeferredTaxState;
  preferences: Preferences;
  t: DeferredTaxText;
}) {
  const { language, teaching } = preferences;
  if (state.result?.status === "ok")
    return (
      <InterpretButton
        key={`${company} ${JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: {
            kind: "deferredTax",
            inputs: { ...state.inputs, items: state.inputs.items.map((row) => ({ ...row })) },
          },
        }}
        teaching={teaching}
        language={language}
        label={t("deferredTax.explain")}
      />
    );
  const why = state.result ? t("deferredTax.explainTaxLoss") : t("deferredTax.incomplete");
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="deferred-tax-blocked"
      >
        ✦ {t("deferredTax.explain")}
      </button>
      <span id="deferred-tax-blocked" className="deferred-tax-note">
        {why} {t("deferredTax.explainBlocked")}
      </span>
    </>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = deferredTaxText(language);
  const state = useDeferredTax();
  return (
    <>
      <DeferredTaxInputsCard state={state} t={t} />
      <section className="deferred-tax-results" aria-labelledby="deferred-tax-results">
        <div className="deferred-tax-head">
          <h3 id="deferred-tax-results">{t("deferredTax.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <DeferredTaxResult
            inputs={state.inputs}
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
