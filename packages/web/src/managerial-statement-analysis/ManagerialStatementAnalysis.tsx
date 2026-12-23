import { managerialStatementAnalysisTeaching } from "@erp/core/contracts/managerial-statement-analysis";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./managerial-statement-analysis-form.ts";
import { ManagerialStatementAnalysisInputsCard } from "./managerial-statement-analysis-inputs.tsx";
import {
  type ManagerialStatementAnalysisText,
  managerialStatementAnalysisPageText,
} from "./managerial-statement-analysis-labels.ts";
import {
  ManagerialStatementAnalysisResult,
  ManagerialStatementAnalysisRules,
} from "./managerial-statement-analysis-result.tsx";
import { useManagerialStatementAnalysis } from "./use-managerial-statement-analysis.ts";
import "./managerial-statement-analysis.css";

/**
 * FAMA-89 (D1337): MA-41's managerial statement analysis — the improved DuPont system and the
 * chain substitution of ROE's change. A teaching calculator: calculated in the browser as the
 * inputs are typed; nothing is read from or written to the books.
 */
export default function ManagerialStatementAnalysis({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = managerialStatementAnalysisPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page msa">
          <PageHeader
            title={t("msa.title")}
            description={t("msa.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("msa.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("msa.teachingTitle")}>
            {managerialStatementAnalysisTeaching(language).join(language === "zh" ? "" : " ")}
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
  t: ManagerialStatementAnalysisText;
};

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useManagerialStatementAnalysis();
  return (
    <>
      <ManagerialStatementAnalysisInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="msa"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "managerialStatementAnalysis", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <ManagerialStatementAnalysisRules rules={state.rules} t={t} />}
        {state.result && (
          <ManagerialStatementAnalysisResult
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
