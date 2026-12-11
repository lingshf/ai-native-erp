import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { FlexibleBudgetInputsCard } from "./flexible-budget-inputs.tsx";
import { flexibleBudgetText } from "./flexible-budget-labels.ts";
import { FlexibleBudgetTables } from "./flexible-budget-result.tsx";
import { useFlexibleBudget } from "./use-flexible-budget.ts";
import "./flexible-budget.css";

/**
 * FAMA-12 (D903): flexible budget and overhead variances of one product (MA-5). Calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export function FlexibleBudget({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = flexibleBudgetText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page flexible-budget">
          <PageHeader
            title={t("flexibleBudget.title")}
            description={t("flexibleBudget.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("flexibleBudget.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("flexibleBudget.teachingTitle")}>
            {t("flexibleBudget.teaching")}
          </TeachingTip>
          <FlexibleBudgetWorkspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

function FlexibleBudgetWorkspace({
  company,
  preferences,
}: {
  company: string;
  preferences: Preferences;
}) {
  const { language, teaching } = preferences;
  const t = flexibleBudgetText(language);
  const { inputs, setField, loadSample, fieldIssues, result } = useFlexibleBudget();
  return (
    <>
      <FlexibleBudgetInputsCard
        inputs={inputs}
        setField={setField}
        loadSample={loadSample}
        fieldIssues={fieldIssues}
        t={t}
      />
      {result ? (
        <>
          <FlexibleBudgetTables inputs={inputs} result={result} language={language} t={t} />
          <div className="flexible-budget-ai">
            <InterpretButton
              key={`${company} ${JSON.stringify(inputs)}`}
              target={{ company, month: thisMonth(), scope: { kind: "flexibleBudget", inputs } }}
              teaching={teaching}
              language={language}
              label={t("flexibleBudget.explain")}
            />
          </div>
        </>
      ) : (
        <p className="flexible-budget-incomplete">{t("flexibleBudget.incomplete")}</p>
      )}
    </>
  );
}
