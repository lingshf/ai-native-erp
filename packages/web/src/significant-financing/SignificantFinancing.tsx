// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./significant-financing-form.ts";
import { SignificantFinancingInputsCard } from "./significant-financing-inputs.tsx";
import {
  type SignificantFinancingText,
  significantFinancingPageText,
} from "./significant-financing-labels.ts";
import { SignificantFinancingResult } from "./significant-financing-result.tsx";
import { useSignificantFinancing } from "./use-significant-financing.ts";
import "./significant-financing.css";

/**
 * FAMA-98 (D1364): FA-48's significant financing component — the transaction price when payment
 * and transfer are years apart, the financing component, and its interest year by year by the
 * effective interest method. A teaching calculator: calculated in the browser as the inputs are
 * typed; nothing is read from or written to the books.
 */
export default function SignificantFinancing({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = significantFinancingPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page sfc">
          <PageHeader
            title={t("sfc.title")}
            description={t("sfc.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("sfc.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("sfc.teachingTitle")}>
            {t("sfc.teachingSummary")}
          </TeachingTip>
          <SignificantFinancingCalculator company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type CalculatorProps = {
  company: string;
  preferences: Preferences;
  t: SignificantFinancingText;
};

/**
 * The inputs card and the shared results area; no Calculate button, the result follows inputs.
 * There is no whole-set rule, so the results area holds only the result.
 */
function SignificantFinancingCalculator({ company, preferences, t }: CalculatorProps) {
  const { language } = preferences;
  const state = useSignificantFinancing();
  return (
    <>
      <SignificantFinancingInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="sfc"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "significantFinancing", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.result && (
          <SignificantFinancingResult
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
