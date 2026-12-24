// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./sales-with-right-of-return-form.ts";
import { SalesWithRightOfReturnInputsCard } from "./sales-with-right-of-return-inputs.tsx";
import {
  type SalesWithRightOfReturnText,
  salesWithRightOfReturnPageText,
} from "./sales-with-right-of-return-labels.ts";
import {
  SalesWithRightOfReturnResult,
  SalesWithRightOfReturnRules,
} from "./sales-with-right-of-return-result.tsx";
import { useSalesWithRightOfReturn } from "./use-sales-with-right-of-return.ts";
import "./sales-with-right-of-return.css";

/**
 * FAMA-94 (D1352): FA-46's sale with a right of return — the refund liability and return asset
 * at sale, at the balance sheet date and when returns end. A teaching calculator: calculated in
 * the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function SalesWithRightOfReturn({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = salesWithRightOfReturnPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page swr">
          <PageHeader
            title={t("swr.title")}
            description={t("swr.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("swr.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("swr.teachingTitle")}>
            {t("swr.teachingSummary")}
          </TeachingTip>
          <SalesWithRightOfReturnCalculator company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type CalculatorProps = {
  company: string;
  preferences: Preferences;
  t: SalesWithRightOfReturnText;
};

/** The inputs card and the shared results area; no Calculate button: the result follows the inputs. */
function SalesWithRightOfReturnCalculator({ company, preferences, t }: CalculatorProps) {
  const { language } = preferences;
  const state = useSalesWithRightOfReturn();
  return (
    <>
      <SalesWithRightOfReturnInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="swr"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "salesWithRightOfReturn", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <SalesWithRightOfReturnRules rules={state.rules} t={t} />}
        {state.result && (
          <SalesWithRightOfReturnResult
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
