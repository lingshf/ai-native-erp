import { useEffect } from "react";
import {
  type CostingSourceType,
  costingSourceTypes,
  processCostingMethods,
} from "@erp/core/contracts/costing-posting";
import { JobCostingInputsCard } from "../management/job-costing-inputs.tsx";
import { jobCostingText } from "../management/job-costing-labels.ts";
import { ProcessCostingInputs } from "../management/process-costing-inputs.tsx";
import { processCostingText } from "../management/process-costing-labels.ts";
import { useJobCosting } from "../management/use-job-costing.ts";
import { useProcessCosting } from "../management/use-process-costing.ts";
import "../management/process-costing.css";
import type { Language } from "../ui/labels.ts";
import type { CostingText } from "./costing-labels.ts";
import type { PostingForm, SourceInputs } from "./use-posting-form.ts";

type Block = { form: PostingForm; t: CostingText };

/** One fieldset of radios; its refusal, if any, sits right below them. */
function Radios<Value extends string>({
  name,
  legend,
  values,
  checked,
  label,
  refusal,
  onChange,
}: {
  name: string;
  legend: string;
  values: readonly Value[];
  checked: Value | null;
  label: (value: Value) => string;
  refusal?: string | undefined;
  onChange: (value: Value) => void;
}) {
  const errorId = `${name}-error`;
  return (
    <fieldset className="ui-field" aria-describedby={refusal ? errorId : undefined}>
      <legend>{legend}</legend>
      {values.map((value) => (
        <label key={value}>
          <input
            type="radio"
            name={name}
            value={value}
            checked={checked === value}
            onChange={() => onChange(value)}
          />{" "}
          {label(value)}
        </label>
      ))}
      {refusal && (
        <p id={errorId} className="ui-error-text">
          {refusal}
        </p>
      )}
    </fieldset>
  );
}

/** §1 block 1: the source type (GL-COST-02: job order or process costing), batch number and date. */
export function SourceBlock({ form, t }: Block) {
  const dateRefusal = form.refusals.find((refusal) => refusal.path === "accountingDate");
  return (
    <fieldset className="costing-source">
      <legend>{t("costing.block.source")}</legend>
      <Radios<CostingSourceType>
        name="costing-sourceType"
        legend={t("costing.column.sourceType")}
        values={costingSourceTypes}
        checked={form.sourceType}
        label={(value) => t(`costing.sourceType.${value}`)}
        onChange={form.setSourceType}
      />
      <div className="ui-field">
        <label htmlFor="costing-sourceRef">{t("costing.column.sourceRef")}</label>
        <input
          id="costing-sourceRef"
          required
          maxLength={40}
          aria-describedby="costing-sourceRef-hint"
          value={form.sourceRef}
          onChange={(event) => form.setSourceRef(event.target.value)}
        />
        <small id="costing-sourceRef-hint">{t("costing.sourceRefHint")}</small>
      </div>
      <div className="ui-field">
        <label htmlFor="costing-accountingDate">{t("costing.column.accountingDate")}</label>
        <input
          id="costing-accountingDate"
          type="date"
          required
          value={form.accountingDate}
          aria-invalid={dateRefusal !== undefined}
          aria-describedby={dateRefusal ? "costing-accountingDate-error" : undefined}
          onChange={(event) => form.setAccountingDate(event.target.value)}
        />
        {dateRefusal && (
          <p id="costing-accountingDate-error" className="ui-error-text">
            {t(dateRefusal.key)}
          </p>
        )}
      </div>
    </fieldset>
  );
}

/** GL-COST-02 §1: the method, never defaulted; a method that does not apply is refused beside it. */
export function MethodBlock({ form, t }: Block) {
  const refusal = form.refusals.find((shown) => shown.path === "method");
  return (
    <Radios
      name="costing-method"
      legend={t("costing.method")}
      values={processCostingMethods}
      checked={form.method}
      label={(value) => t(`costing.method.${value}`)}
      refusal={refusal && t(refusal.key)}
      onChange={form.setMethod}
    />
  );
}

type Inputs = { language: Language; onInputs: (source: SourceInputs) => void };

/** §1 block 2 for job order costing: MA-15's card, state and rules. */
export function JobInputsBlock({ language, onInputs }: Inputs) {
  const job = useJobCosting();
  useEffect(
    () => onInputs({ sourceType: "jobCosting", inputs: job.inputs }),
    [job.inputs, onInputs],
  );
  return <JobCostingInputsCard state={job} t={jobCostingText(language)} />;
}

/** GL-COST-02 §1 block 2 for process costing: MA-8's nine fields, state and rules. */
export function ProcessInputsBlock({ language, onInputs }: Inputs) {
  const process = useProcessCosting();
  useEffect(
    () => onInputs({ sourceType: "processCosting", inputs: process.inputs }),
    [process.inputs, onInputs],
  );
  return <ProcessCostingInputs state={process} t={processCostingText(language)} />;
}
