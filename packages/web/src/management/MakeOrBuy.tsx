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

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: MakeOrBuyState, t: MakeOrBuyText) {
  return state.result ? undefined : `${t("makeOrBuy.incomplete")} ${t("makeOrBuy.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; until there is a result it is blocked (D1110) and
 * says why. The blocked button has its own key, so an open panel closes when an input breaks.
 */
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
  const blocked = blockedReason(state, t);
  return (
    <>
      <InterpretButton
        key={`${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "makeOrBuy", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("makeOrBuy.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="make-or-buy-blocked" className="make-or-buy-note">
          {blocked}
        </span>
      )}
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
