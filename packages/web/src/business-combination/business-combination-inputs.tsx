import {
  type BusinessCombinationFieldCode,
  type BusinessCombinationNumberField,
  businessCombinationControlTypes,
  businessCombinationFieldRange,
  businessCombinationNumberFields,
} from "@erp/core/contracts/business-combination";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BusinessCombinationText } from "./business-combination-labels.ts";
import type { BusinessCombinationState } from "./use-business-combination.ts";

type Shown = { state: BusinessCombinationState; language: Language; t: BusinessCombinationText };

/** A number's problem; the bounds come from the core. */
function issueText(
  field: BusinessCombinationNumberField,
  code: BusinessCombinationFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("bcm.issue.required");
  if (code === "invalid") return t("bcm.issue.invalid");
  const [min, max] = businessCombinationFieldRange(field);
  return t("bcm.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: string) => `bcm-${field}`;

/**
 * The combination type: a native select as FA-36's, first in Tab order and switched with the
 * arrow keys. It always holds one of the two types, so it has no unchosen option and no problem.
 */
function ControlTypeSelect({ state, t }: Shown) {
  const id = fieldId("controlType");
  return (
    <div className="bcm-field">
      <label htmlFor={id}>{t("bcm.controlType")}</label>
      <select
        id={id}
        value={state.form.controlType}
        onChange={(event) => state.set("controlType", event.target.value)}
      >
        {businessCombinationControlTypes.map((type) => (
          <option key={type} value={type}>
            {t(`bcm.controlType.${type}`)}
          </option>
        ))}
      </select>
    </div>
  );
}

/** One labelled number input with a decimal keyboard and its problem, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: BusinessCombinationNumberField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="bcm-field">
      <label htmlFor={id}>{t(`bcm.${field}`)}</label>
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

/** FAMA-79 (D1315): the scope note, then the type and the five numbers in Tab order, and FA-39. */
export function BusinessCombinationInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card bcm-inputs" aria-labelledby="bcm-inputs">
      <h3 id="bcm-inputs">{t("bcm.inputs")}</h3>
      <p className="bcm-note">{t("bcm.assume.scope")}</p>
      <div className="bcm-fields">
        <ControlTypeSelect {...shown} />
        {businessCombinationNumberFields.map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("bcm.sample")}
        </button>
      </div>
    </section>
  );
}
