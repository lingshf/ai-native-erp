// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./option-valuation-form.ts";
import { OptionValuationInputsCard } from "./option-valuation-inputs.tsx";
import { type OptionValuationText, optionValuationPageText } from "./option-valuation-labels.ts";
import { OptionValuationResult, OptionValuationRules } from "./option-valuation-result.tsx";
import { useOptionValuation } from "./use-option-valuation.ts";
import "./option-valuation.css";

/**
 * FAMA-78 (D1312): MA-35's single-period binomial option valuation. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function OptionValuation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = optionValuationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ov">
          <PageHeader title={t("ov.title")} description={t("ov.description")} context={selector} />
          <MessageBar tone="info">{t("ov.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ov.teachingTitle")}>
            {t("ov.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: OptionValuationText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useOptionValuation();
  return (
    <>
      <OptionValuationInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="ov"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "optionValuation", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <OptionValuationRules rules={state.rules} t={t} />}
        {state.result && (
          <OptionValuationResult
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
