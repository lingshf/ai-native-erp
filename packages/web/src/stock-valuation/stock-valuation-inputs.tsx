import {
  type StockValuationField,
  type StockValuationFieldCode,
  stockValuationFieldRange,
  stockValuationFields,
} from "@erp/core/contracts/stock-valuation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { StockValuationText } from "./stock-valuation-labels.ts";
import type { StockValuationState } from "./use-stock-valuation.ts";

type Shown = { state: StockValuationState; language: Language; t: StockValuationText };

/** A field's problem; the bounds come from the core. */
function issueText(
  field: StockValuationField,
  code: StockValuationFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("sv.issue.required");
  if (code === "invalid") return t("sv.issue.invalid");
  const [min, max] = stockValuationFieldRange(field);
  return t("sv.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: StockValuationField) => `sv-${field}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: StockValuationField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="sv-field">
      <label htmlFor={id}>{t(`sv.${field}`)}</label>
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

/** FAMA-72 (D1290): the scope notes, then the one group in Tab order and MA-31. */
export function StockValuationInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card sv-inputs" aria-labelledby="sv-inputs">
      <h3 id="sv-inputs">{t("sv.inputs")}</h3>
      <ul className="sv-note sv-assumptions">
        <li>{t("sv.assume.scope")}</li>
        <li>{t("sv.assume.value")}</li>
        <li>{t("sv.assume.decision")}</li>
        <li>{t("sv.assume.excluded")}</li>
      </ul>
      <fieldset className="sv-group">
        <legend>{t("sv.group.market")}</legend>
        <div className="sv-fields">
          {stockValuationFields.map((field) => (
            <NumberInput key={field} {...shown} field={field} />
          ))}
        </div>
      </fieldset>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("sv.sample")}
        </button>
      </div>
    </section>
  );
}
