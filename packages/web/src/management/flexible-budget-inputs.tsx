import {
  type FlexibleBudgetInputKey,
  type FlexibleBudgetInputs,
  type FlexibleBudgetIssueCode,
  flexibleBudgetInputKeys,
  flexibleBudgetQuantityKeys,
} from "@erp/core/contracts/flexible-budget";
import type { FlexibleBudgetText } from "./flexible-budget-labels.ts";

function issueText(
  key: FlexibleBudgetInputKey,
  code: FlexibleBudgetIssueCode,
  t: FlexibleBudgetText,
) {
  if (code !== "invalid_decimal") return t(`flexibleBudget.issue.${code}`);
  return t(
    flexibleBudgetQuantityKeys.has(key)
      ? "flexibleBudget.issue.quantity"
      : "flexibleBudget.issue.amount",
  );
}

/**
 * FAMA-12 (D903): the fourteen inputs in the order of the request schema, each with its own error
 * below it, and the MA-5 sample button. The tables follow the inputs as they are typed.
 */
export function FlexibleBudgetInputsCard({
  inputs,
  setField,
  loadSample,
  fieldIssues,
  t,
}: {
  inputs: FlexibleBudgetInputs;
  setField: (key: FlexibleBudgetInputKey, value: string) => void;
  loadSample: () => void;
  fieldIssues: ReadonlyMap<FlexibleBudgetInputKey, FlexibleBudgetIssueCode>;
  t: FlexibleBudgetText;
}) {
  return (
    <section className="card flexible-budget-inputs" aria-labelledby="flexible-budget-inputs-title">
      <h3 id="flexible-budget-inputs-title">{t("flexibleBudget.inputs")}</h3>
      <div className="ui-form-grid">
        {flexibleBudgetInputKeys.map((key) => {
          const code = fieldIssues.get(key);
          const id = `flexible-budget-${key}`;
          return (
            <div className="ui-field" key={key}>
              <label htmlFor={id}>{t(`flexibleBudget.${key}`)}</label>
              <input
                id={id}
                inputMode="decimal"
                required
                aria-invalid={code ? true : undefined}
                aria-describedby={code ? `${id}-issue` : undefined}
                value={inputs[key]}
                onChange={(event) => setField(key, event.target.value)}
              />
              {code && (
                <span id={`${id}-issue`} className="ui-error-text">
                  {issueText(key, code, t)}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={loadSample}>
          {t("flexibleBudget.sample")}
        </button>
      </div>
    </section>
  );
}
