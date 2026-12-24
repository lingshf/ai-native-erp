import { unequalLifeProjectsTeaching } from "@erp/core/contracts/unequal-life-projects";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./unequal-life-projects-form.ts";
import { UnequalLifeProjectsInputsCard } from "./unequal-life-projects-inputs.tsx";
import {
  type UnequalLifeProjectsText,
  unequalLifeProjectsPageText,
} from "./unequal-life-projects-labels.ts";
import {
  UnequalLifeProjectsResult,
  UnequalLifeProjectsRules,
} from "./unequal-life-projects-result.tsx";
import { useUnequalLifeProjects } from "./use-unequal-life-projects.ts";
import "./unequal-life-projects.css";

/**
 * FAMA-97 (D1362): MA-45's mutually exclusive projects with unequal lives — each project's net
 * present value and equivalent annuity, and both repeated over their common period. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function UnequalLifeProjects({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = unequalLifeProjectsPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ulp">
          <PageHeader
            title={t("ulp.title")}
            description={t("ulp.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("ulp.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ulp.teachingTitle")}>
            {unequalLifeProjectsTeaching(language).join(language === "zh" ? "" : " ")}
          </TeachingTip>
          <UnequalLifeProjectsWorkspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type UnequalLifeProjectsWorkspaceProps = {
  company: string;
  preferences: Preferences;
  t: UnequalLifeProjectsText;
};

/** No Calculate button: the result follows the inputs. */
function UnequalLifeProjectsWorkspace({
  company,
  preferences,
  t,
}: UnequalLifeProjectsWorkspaceProps) {
  const { language } = preferences;
  const state = useUnequalLifeProjects();
  return (
    <>
      <UnequalLifeProjectsInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="ulp"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "unequalLifeProjects", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <UnequalLifeProjectsRules rules={state.rules} t={t} />}
        {state.result && (
          <UnequalLifeProjectsResult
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
