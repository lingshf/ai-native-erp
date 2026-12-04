import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { capitalBudgetingText } from "./capital-budgeting-labels.ts";
import { CapitalBudgetingInputsCard } from "./capital-budgeting-inputs.tsx";
import { CapitalBudgetingResults } from "./capital-budgeting-result.tsx";
import { CompanyPage } from "./company-page.tsx";
import { useCapitalBudgeting } from "./use-capital-budgeting.ts";
import "./capital-budgeting.css";

/**
 * FAMA-13 (D904): payback, net present value, profitability index and internal rate of return of
 * one investment (MA-6). Calculated in the browser as the inputs are typed; nothing is read from
 * or written to the books.
 */
export function CapitalBudgeting({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = capitalBudgetingText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page capital-budgeting">
          <PageHeader
            title={t("capitalBudgeting.title")}
            description={t("capitalBudgeting.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("capitalBudgeting.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("capitalBudgeting.teachingTitle")}>
            {t("capitalBudgeting.teaching")}
          </TeachingTip>
          <CapitalBudgetingWorkspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

function CapitalBudgetingWorkspace({
  company,
  preferences,
}: {
  company: string;
  preferences: Preferences;
}) {
  const { language, teaching } = preferences;
  const t = capitalBudgetingText(language);
  const state = useCapitalBudgeting();
  const { inputs, result } = state;
  return (
    <>
      <CapitalBudgetingInputsCard state={state} t={t} />
      {result ? (
        <>
          <CapitalBudgetingResults result={result} language={language} t={t} />
          <div className="capital-budgeting-ai">
            <InterpretButton
              key={`${company} ${JSON.stringify(inputs)}`}
              target={{
                company,
                month: thisMonth(),
                scope: {
                  kind: "capitalBudget",
                  inputs: { ...inputs, cashFlows: [...inputs.cashFlows] },
                },
              }}
              teaching={teaching}
              language={language}
              label={t("capitalBudgeting.explain")}
            />
          </div>
        </>
      ) : (
        <p className="capital-budgeting-note">{t("capitalBudgeting.incomplete")}</p>
      )}
    </>
  );
}
