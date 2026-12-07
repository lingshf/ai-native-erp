import { useState } from "react";
import type { CvpInputsDto } from "@erp/core/contracts/management-accounting";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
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
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page cvp">
          <PageHeader
            title={t("cvp.title")}
            description={t("cvp.description")}
            context={selector}
          />
          <TeachingTip teaching={teaching} title={t("cvp.teachingTitle")}>
            {t("cvp.teaching")}
          </TeachingTip>
          <CvpWorkspace key={company} company={company} preferences={preferences} />
        </section>
      )}
    />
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
