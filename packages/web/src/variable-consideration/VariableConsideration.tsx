// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./variable-consideration-form.ts";
import { VariableConsiderationInputsCard } from "./variable-consideration-inputs.tsx";
import {
  type VariableConsiderationText,
  variableConsiderationPageText,
} from "./variable-consideration-labels.ts";
import {
  VariableConsiderationResult,
  VariableConsiderationRules,
} from "./variable-consideration-result.tsx";
import { useVariableConsideration } from "./use-variable-consideration.ts";
import "./variable-consideration.css";

/**
 * FAMA-90 (D1340): FA-44's variable consideration. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function VariableConsideration({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = variableConsiderationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page vc">
          <PageHeader title={t("vc.title")} description={t("vc.description")} context={selector} />
          <MessageBar tone="info">{t("vc.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("vc.teachingTitle")}>
            {t("vc.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: VariableConsiderationText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useVariableConsideration();
  return (
    <>
      <VariableConsiderationInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="vc"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "variableConsideration", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <VariableConsiderationRules rules={state.rules} t={t} />}
        {state.result && (
          <VariableConsiderationResult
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
