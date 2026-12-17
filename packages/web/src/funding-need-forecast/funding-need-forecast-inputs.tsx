import type {
  FundingNeedForecastField,
  FundingNeedForecastFieldCode,
} from "@erp/core/contracts/funding-need-forecast";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  FundingNeedForecastKey,
  FundingNeedForecastText,
} from "./funding-need-forecast-labels.ts";
import type { FundingNeedForecastState } from "./use-funding-need-forecast.ts";

type Shown = { state: FundingNeedForecastState; language: Language; t: FundingNeedForecastText };

const MAX_AMOUNT = "999999999.99";
const MAX_RATIO = "100.00";

/** The two input groups in Tab order (D1278 page). */
const groups = [
  ["fnf.group.sales", ["baseSales", "forecastSales", "operatingAssets", "operatingLiabilities"]],
  ["fnf.group.funding", ["netProfitMargin", "payoutRatio", "financialAssets"]],
] as const satisfies readonly (readonly [
  FundingNeedForecastKey,
  readonly FundingNeedForecastField[],
])[];

const isRatio = (field: FundingNeedForecastField) =>
  field === "netProfitMargin" || field === "payoutRatio";
const isSales = (field: FundingNeedForecastField) =>
  field === "baseSales" || field === "forecastSales";

/** A field's problem; sales start at 0.01, other amounts at 0, and ratios run to 100.00. */
function issueText(
  field: FundingNeedForecastField,
  code: FundingNeedForecastFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("fnf.issue.required");
  if (code === "invalid") return t("fnf.issue.invalid");
  const min = isSales(field) ? decimalText("0.01", language) : "0";
  const max = isRatio(field) ? MAX_RATIO : MAX_AMOUNT;
  return t("fnf.issue.range", { min, max: decimalText(max, language) });
}

export const fieldId = (field: FundingNeedForecastField) => `fnf-${field}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: FundingNeedForecastField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="fnf-field">
      <label htmlFor={id}>{t(`fnf.${field}`)}</label>
      <input
        id={id}
        inputMode="decimal"
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form[field]}
        onChange={(event) => state.set(field, event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(field, code, shown)}
        </span>
      )}
    </div>
  );
}

/** FAMA-70 (D1278): the notes on the inputs, then the two groups in Tab order and MA-29. */
export function FundingNeedForecastInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card fnf-inputs" aria-labelledby="fnf-inputs">
      <h3 id="fnf-inputs">{t("fnf.inputs")}</h3>
      <ul className="fnf-note fnf-assumptions">
        <li>{t("fnf.assume.method")}</li>
        <li>{t("fnf.assume.funding")}</li>
        <li>{t("fnf.assume.scope")}</li>
      </ul>
      {groups.map(([legend, fields]) => (
        <fieldset key={legend} className="fnf-group">
          <legend>{t(legend)}</legend>
          <div className="fnf-fields">
            {fields.map((field) => (
              <NumberInput key={field} {...shown} field={field} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("fnf.sample")}
        </button>
      </div>
    </section>
  );
}
