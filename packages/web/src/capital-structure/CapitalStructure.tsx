import { capitalStructureTeaching } from "@erp/core/contracts/capital-structure";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./capital-structure-form.ts";
import { CapitalStructureInputsCard } from "./capital-structure-inputs.tsx";
import { type CapitalStructureText, capitalStructurePageText } from "./capital-structure-labels.ts";
import { CapitalStructureResult, CapitalStructureRules } from "./capital-structure-result.tsx";
import { useCapitalStructure } from "./use-capital-structure.ts";
import "./capital-structure.css";

/**
 * FAMA-99 (D1365): MA-46's capital structure decision — each of three debt plans' cost of equity,
 * equity value, enterprise value and weighted average cost of capital, and which plan both
 * methods choose. A teaching calculator: calculated in the browser as the inputs are typed;
 * nothing is read from or written to the books.
 */
export default function CapitalStructure({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = capitalStructurePageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page csd">
          <PageHeader
            title={t("csd.title")}
            description={t("csd.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("csd.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("csd.teachingTitle")}>
            {capitalStructureTeaching(language).join(language === "zh" ? "" : " ")}
          </TeachingTip>
          <CapitalStructureBody company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type CapitalStructureBodyProps = {
  company: string;
  preferences: Preferences;
  t: CapitalStructureText;
};

/**
 * The inputs card, then the shared `CalculatorResults` (results heading, ✦ and its blocked
 * reasons) around the broken rule or the result. No Calculate button: the result follows the
 * inputs.
 */
function CapitalStructureBody({ company, preferences, t }: CapitalStructureBodyProps) {
  const { language } = preferences;
  const state = useCapitalStructure();
  return (
    <>
      <CapitalStructureInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="csd"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "capitalStructure", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <CapitalStructureRules rules={state.rules} t={t} />}
        {state.result && (
          <CapitalStructureResult
            result={state.result}
            input={state.form}
            language={language}
            t={t}
          />
        )}
      </CalculatorResults>
    </>
  );
}
