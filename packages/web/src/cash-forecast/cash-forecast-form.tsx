import {
  CASH_FORECAST_MAX_DELAY,
  CASH_FORECAST_MAX_WEEKS,
  type CashForecastField,
  type CashForecastFieldCode,
  cashForecastOverdueValues,
} from "@erp/core/contracts/cash-forecast";
import type { CashForecastText } from "./cash-forecast-labels.ts";
import type { CashForecastState } from "./use-cash-forecast.ts";

const ranges = {
  weeks: [1, CASH_FORECAST_MAX_WEEKS],
  arDelay: [0, CASH_FORECAST_MAX_DELAY],
  apDelay: [0, CASH_FORECAST_MAX_DELAY],
} as const;

function issueText(field: CashForecastField, code: CashForecastFieldCode, t: CashForecastText) {
  if (code === "required") return t("cf.issue.required");
  if (field === "month") return t(code === "invalid" ? "cf.issue.month" : "cf.issue.monthRange");
  if (code === "invalid") return t("cf.issue.integer");
  const [min, max] = ranges[field];
  return t("cf.issue.range", { min, max });
}

type FieldProps = {
  field: CashForecastField;
  state: CashForecastState;
  t: CashForecastText;
};

/** One labelled text input — text, so `08` and `8.0` stay as typed — and its problem below it. */
function Field({ field, state, t }: FieldProps) {
  const id = `cf-${field}`;
  const code = state.issues.find((issue) => issue.field === field)?.code;
  return (
    <div className="cf-field">
      <label htmlFor={id}>{t(`cf.${field}`)}</label>
      <input
        id={id}
        inputMode={field === "month" ? "text" : "numeric"}
        placeholder={field === "month" ? "YYYY-MM" : undefined}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form[field]}
        onChange={(event) => state.set(field, event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(field, code, t)}
        </span>
      )}
    </div>
  );
}

/**
 * The assumptions, in the tab order the task book fixes: start month, weeks, the two delays,
 * overdue items, then Refresh. The rules are the core's (`cashForecastIssues`), not repeated here.
 */
export function CashForecastFormCard({
  state,
  t,
}: {
  state: CashForecastState;
  t: CashForecastText;
}) {
  return (
    <section className="cf-form" aria-labelledby="cf-assumptions">
      <h3 id="cf-assumptions">{t("cf.assumptions")}</h3>
      <div className="cf-fields">
        <Field field="month" state={state} t={t} />
        <Field field="weeks" state={state} t={t} />
        <Field field="arDelay" state={state} t={t} />
        <Field field="apDelay" state={state} t={t} />
        <div className="cf-field">
          <label htmlFor="cf-overdue">{t("cf.overdue")}</label>
          <select
            id="cf-overdue"
            value={state.form.overdue}
            onChange={(event) => state.set("overdue", event.target.value)}
          >
            {cashForecastOverdueValues.map((value) => (
              <option key={value} value={value}>
                {t(`cf.overdue.${value}`)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
