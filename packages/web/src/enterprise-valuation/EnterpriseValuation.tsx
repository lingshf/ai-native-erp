// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./enterprise-valuation-form.ts";
import { EnterpriseValuationInputsCard } from "./enterprise-valuation-inputs.tsx";
import {
  type EnterpriseValuationText,
  enterpriseValuationPageText,
} from "./enterprise-valuation-labels.ts";
import {
  EnterpriseValuationResult,
  EnterpriseValuationRules,
} from "./enterprise-valuation-result.tsx";
import { useEnterpriseValuation } from "./use-enterprise-valuation.ts";
import "./enterprise-valuation.css";

/**
 * FAMA-73 (D1299): MA-32's enterprise valuation. A teaching calculator: calculated in the browser
 * as the inputs are typed; nothing is read from or written to the books.
 */
export default function EnterpriseValuation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = enterpriseValuationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ev">
          <PageHeader title={t("ev.title")} description={t("ev.description")} context={selector} />
          <MessageBar tone="info">{t("ev.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ev.teachingTitle")}>
            {t("ev.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: EnterpriseValuationText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useEnterpriseValuation();
  return (
    <>
      <EnterpriseValuationInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="ev"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "enterpriseValuation", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <EnterpriseValuationRules rules={state.rules} t={t} />}
        {state.result && (
          <EnterpriseValuationResult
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
