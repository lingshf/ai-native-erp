import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as KeepOrDrop: the preload lists match, which keeps the first screen within its
// budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { ProductMixInputs } from "./product-mix-inputs.tsx";
import { type ProductMixText, productMixText } from "./product-mix-labels.ts";
import { ProductMixResult } from "./product-mix-result.tsx";
import { type ProductMixState, useProductMix } from "./use-product-mix.ts";
import "./product-mix.css";

/**
 * FAMA-24 (D992, D993): which products to make with MA-12's scarce machine hours, ranked by
 * contribution per hour. A teaching calculator: calculated in the browser as the inputs are typed;
 * nothing is read from or written to the books.
 */
export default function ProductMix({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = productMixText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page product-mix">
          <PageHeader
            title={t("productMix.title")}
            description={t("productMix.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("productMix.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("productMix.teachingTitle")}>
            {t("productMix.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: ProductMixState, t: ProductMixText) {
  return state.result
    ? undefined
    : `${t("productMix.incomplete")} ${t("productMix.explainBlocked")}`;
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
  state: ProductMixState;
  preferences: Preferences;
  t: ProductMixText;
}) {
  const { language, teaching } = preferences;
  const blocked = blockedReason(state, t);
  const { products, capacity, fixedCosts } = state.inputs;
  return (
    <>
      <InterpretButton
        key={`${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: {
            kind: "productMix",
            inputs: { products: products.map((product) => ({ ...product })), capacity, fixedCosts },
          },
        }}
        teaching={teaching}
        language={language}
        label={t("productMix.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="product-mix-blocked" className="product-mix-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the analysis follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = productMixText(language);
  const state = useProductMix();
  return (
    <>
      <ProductMixInputs state={state} language={language} t={t} />
      <section className="product-mix-results" aria-labelledby="product-mix-results">
        <div className="product-mix-head">
          <h3 id="product-mix-results">{t("productMix.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <ProductMixResult result={state.result} language={language} teaching={teaching} t={t} />
        )}
      </section>
    </>
  );
}
