// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./equity-method-transition-form.ts";
import { EquityMethodTransitionInputsCard } from "./equity-method-transition-inputs.tsx";
import {
  type EquityMethodTransitionText,
  equityMethodTransitionPageText,
} from "./equity-method-transition-labels.ts";
import {
  EquityMethodTransitionResult,
  EquityMethodTransitionRules,
} from "./equity-method-transition-result.tsx";
import { useEquityMethodTransition } from "./use-equity-method-transition.ts";
import "./equity-method-transition.css";

/**
 * FAMA-86 (D1331): FA-42's change from the cost to the equity method. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function EquityMethodTransition({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = equityMethodTransitionPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page emt">
          <PageHeader
            title={t("emt.title")}
            description={t("emt.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("emt.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("emt.teachingTitle")}>
            {t("emt.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: EquityMethodTransitionText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useEquityMethodTransition();
  return (
    <>
      <EquityMethodTransitionInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="emt"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "equityMethodTransition", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <EquityMethodTransitionRules rules={state.rules} t={t} />}
        {state.result && (
          <EquityMethodTransitionResult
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
