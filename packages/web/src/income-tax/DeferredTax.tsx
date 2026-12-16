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
 * Why the ✦ cannot open, shown beside it and as its description; undefined once the result is `ok`.
 * A `taxLoss` result is shown but the server refuses to explain it; without a result an input is
 * broken.
 */
function blockedReason(state: DeferredTaxState, t: DeferredTaxText) {
  if (state.result?.status === "ok") return undefined;
  const why = state.result ? t("deferredTax.explainTaxLoss") : t("deferredTax.incomplete");
  return `${why} ${t("deferredTax.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; it is blocked (D1110) and says why while an input is
 * broken or the taxable income is a loss (`taxLoss`). Both blocks share one key, so an open panel
 * closes when either begins.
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
  const blocked = blockedReason(state, t);
  return (
    <>
      <InterpretButton
        key={`${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}`}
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
        blocked={blocked}
      />
      {blocked && (
        <span id="deferred-tax-blocked" className="deferred-tax-note">
          {blocked}
        </span>
      )}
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
