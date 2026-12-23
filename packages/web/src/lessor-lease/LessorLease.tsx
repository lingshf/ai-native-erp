// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./lessor-lease-form.ts";
import { LessorLeaseInputsCard } from "./lessor-lease-inputs.tsx";
import { type LessorLeaseText, lessorLeasePageText } from "./lessor-lease-labels.ts";
import { LessorLeaseResult, LessorLeaseRules } from "./lessor-lease-result.tsx";
import { useLessorLease } from "./use-lessor-lease.ts";
import "./lessor-lease.css";

/**
 * FAMA-75 (D1309): FA-38's lessor lease. A teaching calculator: calculated in the browser as the
 * inputs are typed; nothing is read from or written to the books.
 */
export default function LessorLease({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = lessorLeasePageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ll">
          <PageHeader title={t("ll.title")} description={t("ll.description")} context={selector} />
          <MessageBar tone="info">{t("ll.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ll.teachingTitle")}>
            {t("ll.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: LessorLeaseText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useLessorLease();
  return (
    <>
      <LessorLeaseInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="ll"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "lessorLease", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <LessorLeaseRules rules={state.rules} t={t} />}
        {state.result && (
          <LessorLeaseResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </CalculatorResults>
    </>
  );
}
