// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./short-term-financing-form.ts";
import { ShortTermFinancingInputsCard } from "./short-term-financing-inputs.tsx";
import {
  type ShortTermFinancingText,
  shortTermFinancingPageText,
} from "./short-term-financing-labels.ts";
import {
  ShortTermFinancingResult,
  ShortTermFinancingRules,
} from "./short-term-financing-result.tsx";
import { useShortTermFinancing } from "./use-short-term-financing.ts";
import "./short-term-financing.css";

/**
 * FAMA-81 (D1319): MA-37's cost of forgoing a cash discount against the effective rate of a
 * short-term loan. A teaching calculator: calculated in the browser as the inputs are typed;
 * nothing is read from or written to the books.
 */
export default function ShortTermFinancing({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = shortTermFinancingPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page stf">
          <PageHeader
            title={t("stf.title")}
            description={t("stf.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("stf.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("stf.teachingTitle")}>
            {t("stf.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: ShortTermFinancingText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useShortTermFinancing();
  return (
    <>
      <ShortTermFinancingInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="stf"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "shortTermFinancing", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <ShortTermFinancingRules rules={state.rules} t={t} />}
        {state.result && (
          <ShortTermFinancingResult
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
