import { safetyStockTeaching } from "@erp/core/contracts/safety-stock";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./safety-stock-form.ts";
import { SafetyStockInputsCard } from "./safety-stock-inputs.tsx";
import { type SafetyStockText, safetyStockPageText } from "./safety-stock-labels.ts";
import { SafetyStockResult, SafetyStockRules } from "./safety-stock-result.tsx";
import { useSafetyStock } from "./use-safety-stock.ts";
import "./safety-stock.css";

/**
 * FAMA-93 (D1348): MA-43's safety stock — each candidate safety stock's annual stockout and
 * carrying costs from a five-level lead-time demand distribution, and the lowest-cost option. A
 * teaching calculator: calculated in the browser as the inputs are typed; nothing is read from
 * or written to the books.
 */
export default function SafetyStock({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = safetyStockPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ss">
          <PageHeader title={t("ss.title")} description={t("ss.description")} context={selector} />
          <MessageBar tone="info">{t("ss.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ss.teachingTitle")}>
            {safetyStockTeaching(language).join(language === "zh" ? "" : " ")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = {
  company: string;
  preferences: Preferences;
  t: SafetyStockText;
};

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useSafetyStock();
  return (
    <>
      <SafetyStockInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="ss"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "safetyStock", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <SafetyStockRules rules={state.rules} t={t} />}
        {state.result && (
          <SafetyStockResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </CalculatorResults>
    </>
  );
}
