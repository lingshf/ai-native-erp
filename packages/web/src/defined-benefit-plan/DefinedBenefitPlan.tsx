// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./defined-benefit-plan-form.ts";
import { DefinedBenefitPlanInputsCard } from "./defined-benefit-plan-inputs.tsx";
import {
  type DefinedBenefitPlanText,
  definedBenefitPlanPageText,
} from "./defined-benefit-plan-labels.ts";
import {
  DefinedBenefitPlanResult,
  DefinedBenefitPlanRules,
} from "./defined-benefit-plan-result.tsx";
import { useDefinedBenefitPlan } from "./use-defined-benefit-plan.ts";
import "./defined-benefit-plan.css";

/**
 * FAMA-84 (D1326): FA-41's defined benefit plan. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function DefinedBenefitPlan({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = definedBenefitPlanPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page dbp">
          <PageHeader
            title={t("dbp.title")}
            description={t("dbp.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("dbp.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("dbp.teachingTitle")}>
            {t("dbp.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: DefinedBenefitPlanText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useDefinedBenefitPlan();
  return (
    <>
      <DefinedBenefitPlanInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="dbp"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "definedBenefitPlan", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <DefinedBenefitPlanRules rules={state.rules} t={t} />}
        {state.result && (
          <DefinedBenefitPlanResult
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
