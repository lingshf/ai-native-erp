import {
  type OptionValuationField,
  type OptionValuationFieldCode,
  optionValuationFieldRange,
  optionValuationFields,
} from "@erp/core/contracts/option-valuation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { OptionValuationText } from "./option-valuation-labels.ts";
import type { OptionValuationState } from "./use-option-valuation.ts";

type Shown = { state: OptionValuationState; language: Language; t: OptionValuationText };

/** A field's problem; the bounds come from the core. */
function issueText(field: OptionValuationField, code: OptionValuationFieldCode, shown: Shown) {
  const { language, t } = shown;
  if (code === "required") return t("ov.issue.required");
  if (code === "invalid") return t("ov.issue.invalid");
  const [min, max] = optionValuationFieldRange(field);
  return t("ov.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: OptionValuationField) => `ov-${field}`;

/** One labelled decimal input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: OptionValuationField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="ov-field">
      <label htmlFor={id}>{t(`ov.${field}`)}</label>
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

/** FAMA-78 (D1312): the scope notes, then the five fields in Tab order and MA-35. */
export function OptionValuationInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card ov-inputs" aria-labelledby="ov-inputs">
      <h3 id="ov-inputs">{t("ov.inputs")}</h3>
      <ul className="ov-note ov-assumptions">
        <li>{t("ov.assume.scope")}</li>
        <li>{t("ov.assume.moves")}</li>
      </ul>
      <div className="ov-fields">
        {optionValuationFields.map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ov.sample")}
        </button>
      </div>
    </section>
  );
}
