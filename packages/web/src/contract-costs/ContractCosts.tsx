// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./contract-costs-form.ts";
import { ContractCostsInputsCard } from "./contract-costs-inputs.tsx";
import { type ContractCostsText, contractCostsPageText } from "./contract-costs-labels.ts";
import { ContractCostsResult, ContractCostsRules } from "./contract-costs-result.tsx";
import { useContractCosts } from "./use-contract-costs.ts";
import "./contract-costs.css";

/**
 * FAMA-96 (D1361): FA-47's costs of obtaining and fulfilling a contract — which part is an asset,
 * its monthly amortisation and one impairment test of both. A teaching calculator: calculated in
 * the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function ContractCosts({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = contractCostsPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ccs">
          <PageHeader
            title={t("ccs.title")}
            description={t("ccs.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("ccs.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ccs.teachingTitle")}>
            {t("ccs.teachingSummary")}
          </TeachingTip>
          <ContractCostsCalculator company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type CalculatorProps = {
  company: string;
  preferences: Preferences;
  t: ContractCostsText;
};

/** The inputs card and the shared results area; no Calculate button: the result follows the inputs. */
function ContractCostsCalculator({ company, preferences, t }: CalculatorProps) {
  const { language } = preferences;
  const state = useContractCosts();
  return (
    <>
      <ContractCostsInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="ccs"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "contractCosts", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <ContractCostsRules rules={state.rules} t={t} />}
        {state.result && (
          <ContractCostsResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </CalculatorResults>
    </>
  );
}
