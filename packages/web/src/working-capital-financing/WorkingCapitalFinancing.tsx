import { workingCapitalFinancingTeaching } from "@erp/core/contracts/working-capital-financing";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./working-capital-financing-form.ts";
import { WorkingCapitalFinancingInputsCard } from "./working-capital-financing-inputs.tsx";
import {
  type WorkingCapitalFinancingText,
  workingCapitalFinancingPageText,
} from "./working-capital-financing-labels.ts";
import {
  WorkingCapitalFinancingResult,
  WorkingCapitalFinancingRules,
} from "./working-capital-financing-result.tsx";
import { useWorkingCapitalFinancing } from "./use-working-capital-financing.ts";
import "./working-capital-financing.css";

/**
 * FAMA-91 (D1341): MA-42's working capital financing strategy — temporary debt, idle funds and
 * the long-term funding ratio at the trough and the peak, and the strategy the trough ratio
 * shows. A teaching calculator: calculated in the browser as the inputs are typed; nothing is
 * read from or written to the books.
 */
export default function WorkingCapitalFinancing({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = workingCapitalFinancingPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page wcf">
          <PageHeader
            title={t("wcf.title")}
            description={t("wcf.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("wcf.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("wcf.teachingTitle")}>
            {workingCapitalFinancingTeaching(language).join(language === "zh" ? "" : " ")}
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
  t: WorkingCapitalFinancingText;
};

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useWorkingCapitalFinancing();
  return (
    <>
      <WorkingCapitalFinancingInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="wcf"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "workingCapitalFinancing", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <WorkingCapitalFinancingRules rules={state.rules} t={t} />}
        {state.result && (
          <WorkingCapitalFinancingResult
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
