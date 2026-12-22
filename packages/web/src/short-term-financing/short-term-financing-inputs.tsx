import {
  type ShortTermFinancingField,
  type ShortTermFinancingFieldCode,
  shortTermFinancingFieldRange,
  shortTermFinancingFieldWhole,
  shortTermFinancingFields,
} from "@erp/core/contracts/short-term-financing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ShortTermFinancingText } from "./short-term-financing-labels.ts";
import type { ShortTermFinancingState } from "./use-short-term-financing.ts";

type Shown = { state: ShortTermFinancingState; language: Language; t: ShortTermFinancingText };

/** A field's problem; the bounds come from the core. */
function issueText(
  field: ShortTermFinancingField,
  code: ShortTermFinancingFieldCode,
  shown: Shown,
) {
  const { language, t } = shown;
  if (code === "required") return t("stf.issue.required");
  if (code === "invalid")
    return t(shortTermFinancingFieldWhole(field) ? "stf.issue.whole" : "stf.issue.invalid");
  const [min, max] = shortTermFinancingFieldRange(field);
  return t("stf.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: ShortTermFinancingField) => `stf-${field}`;

/**
 * One labelled input and its problem right below it, read out by `role="alert"`. The two day
 * counts take a numeric keyboard, the three rates a decimal one (FA-38's rule).
 */
function NumberInput({ field, ...shown }: Shown & { field: ShortTermFinancingField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="stf-field">
      <label htmlFor={id}>{t(`stf.${field}`)}</label>
      <input
        id={id}
        inputMode={shortTermFinancingFieldWhole(field) ? "numeric" : "decimal"}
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

/** FAMA-81 (D1319): the scope notes, then the five fields in Tab order and MA-37. */
export function ShortTermFinancingInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card stf-inputs" aria-labelledby="stf-inputs">
      <h3 id="stf-inputs">{t("stf.inputs")}</h3>
      <ul className="stf-note stf-assumptions">
        <li>{t("stf.assume.scope")}</li>
        <li>{t("stf.assume.units")}</li>
      </ul>
      <div className="stf-fields">
        {shortTermFinancingFields.map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("stf.sample")}
        </button>
      </div>
    </section>
  );
}
