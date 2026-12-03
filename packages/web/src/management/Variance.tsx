import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { VarianceAccountsDto, VarianceInputsDto } from "@erp/core/contracts/variance";
import { offerAiHandoff } from "../ai-handoff.ts";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { activeCompany, missingCompany } from "../companies/company-switcher.tsx";
import { useCompanyPages } from "../companies/sandbox-banner.tsx";
import { mayLeaveGuarded } from "../leave-guard-history.ts";
import { CompanySelector } from "../ledger-reports/company-selector.tsx";
import { ledgerT } from "../ledger-reports/types.ts";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { type ChosenAccounts, VarianceAccountsCard } from "./variance-accounts.tsx";
import { ma2Inputs, VarianceInputsCard } from "./variance-inputs.tsx";
import { varianceIssues } from "./variance-issues.ts";
import { varianceText } from "./variance-labels.ts";
import { VarianceResultTable } from "./variance-result.tsx";
import { useVarianceAccounts, useVarianceCalculation } from "./use-variance.ts";
import "./variance.css";

/**
 * FAMA-07 (D863): standard cost variances of one product. The variances are calculated, never
 * stored; the entry is checked by the journal preview and filled into Journals unsaved (D835).
 */
export function Variance({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = varianceText(language);
  const [params, setParams] = useSearchParams();
  const companies = useCompanyPages();
  const items = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const asked = params.get("company");
  const company = activeCompany(items, asked);
  if (companies.isPending) return <p role="status">{t("master.loading")}</p>;
  if (companies.isSuccess && !company && asked !== null)
    return (
      <MessageBar tone="danger" role="alert">
        {missingCompany(language, asked)}
      </MessageBar>
    );
  if (companies.isError || !company)
    return (
      <MessageBar tone="danger" role="alert">
        {t("master.error")}{" "}
        <button type="button" className="btn btn-secondary" onClick={() => companies.refetch()}>
          {t("master.retry")}
        </button>
      </MessageBar>
    );
  const selector = (
    <CompanySelector
      items={items}
      company={company}
      locked={false}
      hasNextPage={companies.hasNextPage}
      onSelect={(code) => setParams({ company: code })}
      onLoadMore={() => void companies.fetchNextPage()}
      t={ledgerT(language)}
      language={language}
    />
  );
  return (
    <section className="page variance">
      <PageHeader
        title={t("variance.title")}
        description={t("variance.description")}
        context={selector}
      />
      <TeachingTip teaching={teaching} title={t("variance.teachingTitle")}>
        {t("variance.teaching")}
      </TeachingTip>
      <VarianceWorkspace key={company.code} company={company.code} preferences={preferences} />
    </section>
  );
}

const today = () => new Date().toLocaleDateString("sv-SE");

function VarianceWorkspace({
  company,
  preferences,
}: {
  company: string;
  preferences: Preferences;
}) {
  const { language, teaching } = preferences;
  const t = varianceText(language);
  const navigate = useNavigate();
  const accounts = useVarianceAccounts(company);
  const calculation = useVarianceCalculation();
  const entry = useVarianceCalculation();
  const [inputs, setInputs] = useState<VarianceInputsDto>(ma2Inputs);
  const [date, setDate] = useState(today);
  const [chosen, choose] = useState<ChosenAccounts>({});
  const result = calculation.data;
  const calculated = calculation.variables?.inputs;
  const calculate = (next: VarianceInputsDto) => {
    entry.reset();
    calculation.mutate({ company, date, inputs: next });
  };
  const fill = (accounts: VarianceAccountsDto) => {
    if (!calculated) return;
    entry.mutate(
      { company, date, inputs: calculated, accounts },
      {
        onSuccess: ({ candidate }) => {
          if (!candidate || !mayLeaveGuarded()) return;
          offerAiHandoff({ company, page: "journals", draft: candidate });
          navigate(`/journals?company=${encodeURIComponent(company)}`);
        },
      },
    );
  };
  const calculationIssues = calculation.isError && varianceIssues(calculation.error, [], t);
  return (
    <>
      <VarianceInputsCard
        inputs={inputs}
        setInputs={setInputs}
        date={date}
        setDate={setDate}
        calculate={calculate}
        pending={calculation.isPending}
        t={t}
      />
      {calculationIssues && (
        <MessageBar tone="danger" role="alert">
          {calculationIssues.top.join(" ")}
        </MessageBar>
      )}
      {result && calculated && (
        <>
          <VarianceResultTable result={result} language={language} t={t} />
          <div className="variance-ai">
            <InterpretButton
              key={`${date.slice(0, 7)} ${JSON.stringify(calculated)}`}
              target={{
                company,
                month: date.slice(0, 7),
                scope: { kind: "variance", inputs: calculated },
              }}
              teaching={teaching}
              language={language}
            />
          </div>
          <VarianceAccountsCard
            options={accounts.options}
            failed={accounts.failed}
            chosen={chosen}
            choose={choose}
            fill={fill}
            pending={entry.isPending}
            issues={entry.isError ? varianceIssues(entry.error, result.lines, t) : null}
            t={t}
          />
        </>
      )}
    </>
  );
}
