import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as SpecialOrder: the preload lists match, which keeps the first screen within
// its D956 budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { MakeOrBuyInputs } from "./make-or-buy-inputs.tsx";
import { type MakeOrBuyText, makeOrBuyText } from "./make-or-buy-labels.ts";
import { MakeOrBuyResult } from "./make-or-buy-result.tsx";
import { type MakeOrBuyState, useMakeOrBuy } from "./use-make-or-buy.ts";
import "./make-or-buy.css";

/**
 * FAMA-21 (D959): whether to make or buy MA-10's part, by relevant costs. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function MakeOrBuy({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = makeOrBuyText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page make-or-buy">
          <PageHeader
            title={t("makeOrBuy.title")}
            description={t("makeOrBuy.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("makeOrBuy.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("makeOrBuy.teachingTitle")}>
            {t("makeOrBuy.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** The read-only ✦ beside the results heading; while an input is broken it is disabled and says why. */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: MakeOrBuyState;
  preferences: Preferences;
  t: MakeOrBuyText;
}) {
  const { language, teaching } = preferences;
  if (state.result)
    return (
      <InterpretButton
        key={`${company} ${JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "makeOrBuy", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("makeOrBuy.explain")}
      />
    );
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="make-or-buy-blocked"
      >
        ✦ {t("makeOrBuy.explain")}
      </button>
      <span id="make-or-buy-blocked" className="make-or-buy-note">
        {t("makeOrBuy.incomplete")} {t("makeOrBuy.explainBlocked")}
      </span>
    </>
  );
}

/** D933 ② precedent: no Calculate button — the analysis follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = makeOrBuyText(language);
  const state = useMakeOrBuy();
  return (
    <>
      <MakeOrBuyInputs state={state} t={t} />
      <section className="make-or-buy-results" aria-labelledby="make-or-buy-results">
        <div className="make-or-buy-head">
          <h3 id="make-or-buy-results">{t("makeOrBuy.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <MakeOrBuyResult
            result={state.result}
            purchasePrice={state.inputs.purchasePrice}
            language={language}
            teaching={teaching}
            t={t}
          />
        )}
      </section>
    </>
  );
}
