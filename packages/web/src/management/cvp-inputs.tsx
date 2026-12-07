import { type FormEvent, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import type { CvpInputsDto } from "@erp/core/contracts/management-accounting";
import type { CvpText } from "./cvp-labels.ts";

export const inputKeys = [
  "price",
  "unitVariableCost",
  "fixedCost",
  "targetProfit",
  "actualVolume",
] as const satisfies readonly (keyof CvpInputsDto)[];

/** Teaching sample MA-1 (FAMA-03), the same numbers as `@erp/core/textbook` `ma1Cvp.inputs`. */
export const ma1Inputs: CvpInputsDto = {
  price: "60",
  unitVariableCost: "36",
  fixedCost: "12000",
  targetProfit: "6000",
  actualVolume: "800",
};

/** The five inputs, the MA-1 sample button and Calculate. */
export function CvpInputsCard({
  inputs,
  setInputs,
  calculate,
  pending,
  t,
}: {
  inputs: CvpInputsDto;
  setInputs: (inputs: CvpInputsDto) => void;
  calculate: (inputs: CvpInputsDto) => void;
  pending: boolean;
  t: CvpText;
}) {
  function submit(event: FormEvent) {
    event.preventDefault();
    calculate(inputs);
  }
  function loadSample() {
    setInputs(ma1Inputs);
    calculate(ma1Inputs);
  }
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-16 (D962): the page starts with the sample, so `?sample=MA-1` only
  // calculates it, never overwriting typed input. Per chunk: a shared hook costs a chunk (budget).
  useEffect(() => {
    if (params.get("sample") !== "MA-1") return;
    params.delete("sample");
    setParams(params, { replace: true });
    calculate(ma1Inputs);
  });
  return (
    <form className="card cvp-inputs" aria-labelledby="cvp-inputs-title" onSubmit={submit}>
      <h3 id="cvp-inputs-title">{t("cvp.inputs")}</h3>
      <fieldset className="ui-form-grid" disabled={pending}>
        {inputKeys.map((key) => (
          <div className="ui-field" key={key}>
            <label htmlFor={`cvp-${key}`}>{t(`cvp.${key}`)}</label>
            <input
              id={`cvp-${key}`}
              inputMode="decimal"
              required
              pattern="(0|[1-9]\d{0,11})(\.\d{1,6})?"
              title={t("cvp.invalidInput")}
              value={inputs[key]}
              onChange={(event) => setInputs({ ...inputs, [key]: event.target.value.trim() })}
            />
          </div>
        ))}
      </fieldset>
      <div className="ui-form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? t("cvp.calculating") : t("cvp.calculate")}
        </button>
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={loadSample}>
          {t("cvp.sample")}
        </button>
      </div>
    </form>
  );
}

type Issue = { path: readonly (string | number)[]; code: string };
const issueCodes = [
  "contribution_not_positive",
  "invalid_decimal",
  "not_expense_account",
  "no_sales",
  "foreign_currency_sales",
] as const;

type IssueContext = { accounts?: readonly string[]; zeroContribution?: boolean };

/**
 * An issue in words; a field is named by its label, an account by its code. A unit contribution of
 * exactly 0 reads differently from a negative one: no sale loses money, none adds profit either.
 */
export function issueText(issue: Issue, t: CvpText, context: IssueContext = {}): string {
  const code = issueCodes.find((known) => known === issue.code);
  if (!code) return t("master.error");
  if (code === "contribution_not_positive")
    return t(
      context.zeroContribution ? "cvp.issue.contribution_zero" : "cvp.issue.contribution_negative",
    );
  const [head, index] = issue.path;
  const input = inputKeys.find((key) => key === head);
  const field =
    typeof index === "number" ? (context.accounts?.[index] ?? "") : input ? t(`cvp.${input}`) : "";
  return t(`cvp.issue.${code}`, { field });
}
