import {
  type BondValuationField,
  type BondValuationFieldCode,
  bondValuationFieldRange,
  bondValuationFields,
} from "@erp/core/contracts/bond-valuation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BondValuationText } from "./bond-valuation-labels.ts";
import type { BondValuationState } from "./use-bond-valuation.ts";

type Shown = { state: BondValuationState; language: Language; t: BondValuationText };

/** A field's problem; the term takes whole years only, the bounds come from the core. */
function issueText(
  field: BondValuationField,
  code: BondValuationFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("bv.issue.required");
  if (code === "invalid") return t(field === "years" ? "bv.issue.years" : "bv.issue.invalid");
  const [min, max] = bondValuationFieldRange(field);
  return t("bv.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: BondValuationField) => `bv-${field}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: BondValuationField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="bv-field">
      <label htmlFor={id}>{t(`bv.${field}`)}</label>
      <input
        id={id}
        inputMode={field === "years" ? "numeric" : "decimal"}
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

/** FAMA-71 (D1285): the scope notes, then the one group in Tab order and MA-30. */
export function BondValuationInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card bv-inputs" aria-labelledby="bv-inputs">
      <h3 id="bv-inputs">{t("bv.inputs")}</h3>
      <ul className="bv-note bv-assumptions">
        <li>{t("bv.assume.scope")}</li>
        <li>{t("bv.assume.value")}</li>
        <li>{t("bv.assume.excluded")}</li>
      </ul>
      <fieldset className="bv-group">
        <legend>{t("bv.group.terms")}</legend>
        <div className="bv-fields">
          {bondValuationFields.map((field) => (
            <NumberInput key={field} {...shown} field={field} />
          ))}
        </div>
      </fieldset>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("bv.sample")}
        </button>
      </div>
    </section>
  );
}
