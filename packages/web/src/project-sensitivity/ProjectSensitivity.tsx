import { projectSensitivityTeaching } from "@erp/core/contracts/project-sensitivity";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./project-sensitivity-form.ts";
import { ProjectSensitivityInputsCard } from "./project-sensitivity-inputs.tsx";
import {
  type ProjectSensitivityText,
  projectSensitivityPageText,
} from "./project-sensitivity-labels.ts";
import {
  ProjectSensitivityResult,
  ProjectSensitivityRules,
} from "./project-sensitivity-result.tsx";
import { useProjectSensitivity } from "./use-project-sensitivity.ts";
import "./project-sensitivity.css";

/**
 * FAMA-87 (D1332): MA-40's investment project sensitivity analysis. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function ProjectSensitivity({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = projectSensitivityPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page pjs">
          <PageHeader
            title={t("pjs.title")}
            description={t("pjs.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("pjs.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("pjs.teachingTitle")}>
            {projectSensitivityTeaching(language).join(language === "zh" ? "" : " ")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: ProjectSensitivityText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useProjectSensitivity();
  return (
    <>
      <ProjectSensitivityInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="pjs"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "projectSensitivity", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <ProjectSensitivityRules rules={state.rules} t={t} />}
        {state.result && (
          <ProjectSensitivityResult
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
