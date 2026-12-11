import {
  type CashBudgetFieldCode,
  type CashBudgetQuarterlyField,
  type CashBudgetScalarField,
  cashBudgetQuarterlyFields,
  cashBudgetRateFields,
} from "@erp/core/contracts/cash-budget";
import type { CashText } from "./cash-budget-labels.ts";
import type { CashBudgetState } from "./use-cash-budget.ts";

type Shown = { state: CashBudgetState; t: CashText };

const isRate = (field: string) => (cashBudgetRateFields as readonly string[]).includes(field);
const isQuarterly = (field: string): field is CashBudgetQuarterlyField =>
  (cashBudgetQuarterlyFields as readonly string[]).includes(field);

/** A field's problem; "out of range" names the field's own bounds. */
function issueText(field: string, code: CashBudgetFieldCode, t: CashText) {
  if (code !== "out_of_range") return t(`cash.issue.${code}`);
  if (isRate(field)) return t("cash.issue.out_of_range.rate");
  return t(
    field === "borrowUnit"
      ? "cash.issue.out_of_range.borrowUnit"
      : "cash.issue.out_of_range.amount",
  );
}

type InputProps = {
  id: string;
  label: string;
  field: string;
  value: string;
  code: CashBudgetFieldCode | undefined;
  t: CashText;
  onChange: (value: string) => void;
};

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ id, label, field, value, code, t, onChange }: InputProps) {
  return (
    <div className="cash-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="decimal"
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(field, code, t)}
        </span>
      )}
    </div>
  );
}

/** A single field, e.g. `cash-minimumCash`. */
function ScalarInput({ field, state, t }: Shown & { field: CashBudgetScalarField }) {
  return (
    <NumberInput
      id={`cash-${field}`}
      label={t(`cash.field.${field}`)}
      field={field}
      value={state.input[field]}
      code={state.issues.get(field)}
      t={t}
      onChange={(value) => state.setField(field, value)}
    />
  );
}

/** A quarterly field: one fieldset, a box per quarter, e.g. `cash-sales-0` for quarter 1. */
function QuarterInputs({ field, state, t }: Shown & { field: CashBudgetQuarterlyField }) {
  const name = t(`cash.field.${field}`);
  return (
    <fieldset className="cash-quarters">
      <legend>{name}</legend>
      {state.input[field].map((value, k) => (
        <NumberInput
          // biome-ignore lint/suspicious/noArrayIndexKey: there are always four quarters, in order.
          key={k}
          id={`cash-${field}-${k}`}
          label={`${name} ${t("cash.quarter", { n: k + 1 })}`}
          field={field}
          value={value}
          code={state.issues.get(`${field}.${k}`)}
          t={t}
          onChange={(next) => state.setQuarter(field, k, next)}
        />
      ))}
    </fieldset>
  );
}

/** The form's four groups in the order of the core input; each field is listed once. */
const groups = [
  ["sales", ["sales", "collectRate", "openingReceivables"]],
  ["purchases", ["purchaseRate", "payRate", "openingPayables"]],
  ["spending", ["otherExpenses", "capitalSpending", "dividends"]],
  ["financing", ["openingCash", "minimumCash", "borrowUnit", "interestRate"]],
] as const;

/** FAMA-47 (D1136): four fixed quarters, the settlement terms, cash and borrowing; MA-19. */
export function CashBudgetInputsCard({ state, t }: Shown) {
  return (
    <section className="card cash-inputs" aria-labelledby="cash-inputs">
      <h3 id="cash-inputs">{t("cash.inputs")}</h3>
      {groups.map(([group, fields]) => (
        <section key={group} className="cash-group" aria-labelledby={`cash-group-${group}`}>
          <h4 id={`cash-group-${group}`}>{t(`cash.group.${group}`)}</h4>
          {fields.map((field) =>
            isQuarterly(field) ? (
              <QuarterInputs key={field} field={field} state={state} t={t} />
            ) : (
              <ScalarInput key={field} field={field} state={state} t={t} />
            ),
          )}
        </section>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("cash.sample")}
        </button>
      </div>
    </section>
  );
}
