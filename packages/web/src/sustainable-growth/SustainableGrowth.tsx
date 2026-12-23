// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./sustainable-growth-form.ts";
import { SustainableGrowthInputsCard } from "./sustainable-growth-inputs.tsx";
import {
  type SustainableGrowthText,
  sustainableGrowthPageText,
} from "./sustainable-growth-labels.ts";
import { SustainableGrowthResult, SustainableGrowthRules } from "./sustainable-growth-result.tsx";
import { useSustainableGrowth } from "./use-sustainable-growth.ts";
import "./sustainable-growth.css";

/**
 * FAMA-80 (D1316): MA-36's sustainable growth rate on closing equity. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function SustainableGrowth({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = sustainableGrowthPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page sg">
          <PageHeader title={t("sg.title")} description={t("sg.description")} context={selector} />
          <MessageBar tone="info">{t("sg.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("sg.teachingTitle")}>
            {t("sg.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: SustainableGrowthText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useSustainableGrowth();
  return (
    <>
      <SustainableGrowthInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="sg"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "sustainableGrowth", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <SustainableGrowthRules rules={state.rules} t={t} />}
        {state.result && (
          <SustainableGrowthResult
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
