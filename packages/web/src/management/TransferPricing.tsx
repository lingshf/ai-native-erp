import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as InvestmentCenter: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { TransferPricingInputs } from "./transfer-pricing-inputs.tsx";
import { type TransferPricingText, transferPricingText } from "./transfer-pricing-labels.ts";
import { TransferPricingMethods } from "./transfer-pricing-methods.tsx";
import { TransferPricingRange } from "./transfer-pricing-range.tsx";
import { type TransferPricingState, useTransferPricing } from "./use-transfer-pricing.ts";
import "./transfer-pricing.css";

/**
 * FAMA-27 (D1017): MA-14's transfer between two profit centres — the range of prices both accept,
 * and the market, cost-plus and negotiated prices side by side. A teaching calculator: calculated
 * in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function TransferPricing({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = transferPricingText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page transfer">
          <PageHeader
            title={t("transfer.title")}
            description={t("transfer.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("transfer.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("transfer.teachingTitle")}>
            {t("transfer.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: TransferPricingState, t: TransferPricingText) {
  if (state.result) return undefined;
  const empty = Object.values(state.inputs).some((value) => value === "");
  return `${empty ? `${t("transfer.incomplete")} ` : ""}${t("transfer.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; while an input is empty or broken it is blocked
 * (D1110) and says why. The blocked button has its own key, so an open panel closes when an input
 * breaks.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: TransferPricingState;
  preferences: Preferences;
  t: TransferPricingText;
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
          scope: { kind: "transferPricing", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("transfer.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="transfer-blocked" className="transfer-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** The principles in teaching mode: where the bounds come from, the three methods, MA-13. */
function Principles({ t }: { t: TransferPricingText }) {
  return (
    <section className="card transfer-stack" aria-labelledby="transfer-principles">
      <h4 id="transfer-principles">{t("transfer.principlesTitle")}</h4>
      <p>{t("transfer.principlesRange")}</p>
      <p>{t("transfer.principlesMethods")}</p>
      <p>{t("transfer.principlesMa13")}</p>
    </section>
  );
}

/** D933 ② precedent: no Calculate button — the figures follow the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = transferPricingText(language);
  const state = useTransferPricing();
  const { inputs, result, comparisons, claims } = state;
  return (
    <>
      <TransferPricingInputs state={state} t={t} language={language} />
      <section className="transfer-results" aria-labelledby="transfer-results">
        <div className="transfer-head">
          <h3 id="transfer-results">{t("transfer.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {result && claims && (
          <>
            <TransferPricingRange
              inputs={inputs}
              result={result}
              claims={claims}
              language={language}
              t={t}
            />
            <TransferPricingMethods
              inputs={inputs}
              result={result}
              claims={claims}
              comparisons={comparisons}
              language={language}
              t={t}
            />
            {teaching && <Principles t={t} />}
          </>
        )}
      </section>
    </>
  );
}
