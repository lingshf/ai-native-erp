import {
  type CapitalBudgetIssueCode,
  isCapitalBudgetSignedField,
} from "@erp/core/contracts/capital-budgeting";
import type { CapitalBudgetingKey, CapitalBudgetingText } from "./capital-budgeting-labels.ts";
import type { CapitalBudgetingState, CapitalBudgetSpot } from "./use-capital-budgeting.ts";

type Kind = "initialInvestment" | "discountRate" | "cashFlow";
const issueKeys: Record<Kind, Partial<Record<CapitalBudgetIssueCode, CapitalBudgetingKey>>> = {
  initialInvestment: {
    invalid_decimal: "capitalBudgeting.issue.investment",
    too_large: "capitalBudgeting.issue.tooLarge",
    not_positive: "capitalBudgeting.issue.notPositive",
  },
  discountRate: {
    invalid_decimal: "capitalBudgeting.issue.rate",
    too_large: "capitalBudgeting.issue.rateTooLarge",
  },
  cashFlow: {
    invalid_decimal: "capitalBudgeting.issue.cashFlow",
    too_large: "capitalBudgeting.issue.tooLarge",
  },
};

/** One text input with its own error below it, named by `label`; a signed one offers a minus key. */
function DecimalField({
  id,
  label,
  value,
  signed,
  issue,
  onChange,
}: {
  id: string;
  label?: string;
  value: string;
  signed: boolean;
  issue: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <input
        id={id}
        aria-label={label}
        inputMode={signed ? "text" : "decimal"}
        required
        aria-invalid={issue ? true : undefined}
        aria-describedby={issue ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {issue && (
        <span id={`${id}-issue`} className="ui-error-text">
          {issue}
        </span>
      )}
    </>
  );
}

type Props = { state: CapitalBudgetingState; t: CapitalBudgetingText };

function issueOf({ state, t }: Props, spot: CapitalBudgetSpot, kind: Kind) {
  const code = state.fieldIssues.get(spot);
  const key = code && issueKeys[kind][code];
  return key ? t(key) : undefined;
}

/** The yearly cash flows, one row each; a year can be added up to 30 and removed down to one. */
function FlowsTable({ state, t }: Props) {
  const flows = state.inputs.cashFlows;
  return (
    <div className="grid-wrap">
      <table className="grid capital-budgeting-flows">
        <caption>{t("capitalBudgeting.flowsTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("capitalBudgeting.year")}</th>
            <th scope="col">{t("capitalBudgeting.cashFlow")}</th>
            <th scope="col">
              <span className="visually-hidden">{t("capitalBudgeting.actions")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {flows.map((flow, index) => {
            const year = index + 1;
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a row is its year; values are controlled.
              <tr key={index}>
                <th scope="row">{t("capitalBudgeting.yearN", { year })}</th>
                <td>
                  <DecimalField
                    id={`capital-budgeting-year-${year}`}
                    label={t("capitalBudgeting.cashFlowOf", { year })}
                    value={flow}
                    signed={isCapitalBudgetSignedField("cashFlows")}
                    issue={issueOf({ state, t }, `year${year}`, "cashFlow")}
                    onChange={(value) => state.setCashFlow(index, value)}
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={flows.length === 1}
                    onClick={() => state.removeYear(index)}
                  >
                    {t("capitalBudgeting.removeYear", { year })}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-13 (D904): the investment, the rate and the yearly cash flows, each with its own error, and
 * the MA-6 sample button. The results follow the inputs as they are typed.
 */
export function CapitalBudgetingInputsCard({ state, t }: Props) {
  const { inputs, setField } = state;
  return (
    <section
      className="card capital-budgeting-inputs"
      aria-labelledby="capital-budgeting-inputs-title"
    >
      <h3 id="capital-budgeting-inputs-title">{t("capitalBudgeting.inputs")}</h3>
      <div className="ui-form-grid">
        {(["initialInvestment", "discountRate"] as const).map((field) => (
          <div className="ui-field" key={field}>
            <label htmlFor={`capital-budgeting-${field}`}>{t(`capitalBudgeting.${field}`)}</label>
            <DecimalField
              id={`capital-budgeting-${field}`}
              value={inputs[field]}
              signed={isCapitalBudgetSignedField(field)}
              issue={issueOf({ state, t }, field, field)}
              onChange={(value) => setField(field, value)}
            />
          </div>
        ))}
      </div>
      <FlowsTable state={state} t={t} />
      <div className="ui-form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAddYear}
          onClick={state.addYear}
        >
          {t("capitalBudgeting.addYear")}
        </button>
        {!state.canAddYear && (
          <span className="capital-budgeting-note">{t("capitalBudgeting.maxYears")}</span>
        )}
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("capitalBudgeting.sample")}
        </button>
      </div>
    </section>
  );
}
