import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { CvpInputsDto } from "@erp/core/contracts/management-accounting";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { useCompanyPages } from "../companies/sandbox-banner.tsx";
import { CompanySelector } from "../ledger-reports/company-selector.tsx";
import { activeCompany, missingCompany } from "../companies/company-switcher.tsx";
import { ledgerT } from "../ledger-reports/types.ts";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CvpActualsTab } from "./cvp-actuals.tsx";
import { CvpInputsCard, issueText, ma1Inputs } from "./cvp-inputs.tsx";
import { cvpText, sameDecimal } from "./cvp-labels.ts";
import { CvpResultTables } from "./cvp-result.tsx";
import { useCvpCalculation, useCvpOptions } from "./use-cvp.ts";
import "./cvp.css";

/**
 * FAMA-03 (D857): cost-volume-profit for one product. The inputs are typed, taken from the MA-1
 * teaching sample or filled from the month's actuals; the result is calculated, never stored.
 */
export function Cvp({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = cvpText(language);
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
    <section className="page cvp">
      <PageHeader title={t("cvp.title")} description={t("cvp.description")} context={selector} />
      <TeachingTip teaching={teaching} title={t("cvp.teachingTitle")}>
        {t("cvp.teaching")}
      </TeachingTip>
      <CvpWorkspace key={company.code} company={company.code} preferences={preferences} />
    </section>
  );
}

function CvpWorkspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = cvpText(language);
  const options = useCvpOptions(company);
  const calculation = useCvpCalculation();
  const [inputs, setInputs] = useState<CvpInputsDto>(ma1Inputs);
  const [chosenMonth, setMonth] = useState("");
  const month = chosenMonth || options.months[0] || "";
  const calculated = calculation.variables;
  const result = calculation.data;
  const noBreakEven =
    result?.status === "invalid" &&
    result.issues.some((issue) => issue.code === "contribution_not_positive");
  const zeroContribution =
    !!calculated && sameDecimal(calculated.price, calculated.unitVariableCost);
  return (
    <>
      <CvpInputsCard
        inputs={inputs}
        setInputs={setInputs}
        calculate={(next) => calculation.mutate(next)}
        pending={calculation.isPending}
        t={t}
      />
      <CvpActualsTab
        company={company}
        options={options}
        month={month}
        setMonth={setMonth}
        fill={(actuals) => {
          const next = { ...inputs, ...actuals };
          setInputs(next);
          calculation.mutate(next);
        }}
        language={language}
        t={t}
      />
      {calculation.isError && (
        <MessageBar tone="danger" role="alert">
          {t("master.error")}
        </MessageBar>
      )}
      {result?.status === "invalid" && (
        <MessageBar tone={noBreakEven ? "warning" : "danger"} role="alert">
          {noBreakEven && <strong>{t("cvp.noBreakEven")} </strong>}
          {result.issues.map((issue) => issueText(issue, t, { zeroContribution })).join(" ")}
        </MessageBar>
      )}
      {result?.status === "result" && <CvpResultTables result={result} language={language} t={t} />}
      {calculated && month && (result?.status === "result" || noBreakEven) && (
        <InterpretButton
          key={`${month} ${JSON.stringify(calculated)}`}
          target={{ company, month, scope: { kind: "cvp", inputs: calculated } }}
          teaching={teaching}
          language={language}
          label={t("cvp.explain")}
        />
      )}
    </>
  );
}
