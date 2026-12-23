// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./fair-value-measurement-form.ts";
import { FairValueMeasurementInputsCard } from "./fair-value-measurement-inputs.tsx";
import {
  type FairValueMeasurementText,
  fairValueMeasurementPageText,
} from "./fair-value-measurement-labels.ts";
import {
  FairValueMeasurementResult,
  FairValueMeasurementRules,
} from "./fair-value-measurement-result.tsx";
import { useFairValueMeasurement } from "./use-fair-value-measurement.ts";
import "./fair-value-measurement.css";

/**
 * FAMA-82 (D1321): FA-40's fair value measurement. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function FairValueMeasurement({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fairValueMeasurementPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page fvm">
          <PageHeader
            title={t("fvm.title")}
            description={t("fvm.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("fvm.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("fvm.teachingTitle")}>
            {t("fvm.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: FairValueMeasurementText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useFairValueMeasurement();
  return (
    <>
      <FairValueMeasurementInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="fvm"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "fairValueMeasurement", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <FairValueMeasurementRules rules={state.rules} t={t} />}
        {state.result && (
          <FairValueMeasurementResult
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
