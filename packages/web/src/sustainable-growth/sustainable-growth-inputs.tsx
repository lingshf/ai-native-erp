import {
  type SustainableGrowthField,
  type SustainableGrowthFieldCode,
  sustainableGrowthFieldRange,
  sustainableGrowthFields,
} from "@erp/core/contracts/sustainable-growth";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SustainableGrowthText } from "./sustainable-growth-labels.ts";
import type { SustainableGrowthState } from "./use-sustainable-growth.ts";

type Shown = { state: SustainableGrowthState; language: Language; t: SustainableGrowthText };

/** A field's problem; the bounds come from the core. */
function issueText(field: SustainableGrowthField, code: SustainableGrowthFieldCode, shown: Shown) {
  const { language, t } = shown;
  if (code === "required") return t("sg.issue.required");
  if (code === "invalid") return t("sg.issue.invalid");
  const [min, max] = sustainableGrowthFieldRange(field);
  return t("sg.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: SustainableGrowthField) => `sg-${field}`;

/** One labelled decimal input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: SustainableGrowthField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="sg-field">
      <label htmlFor={id}>{t(`sg.${field}`)}</label>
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

/** FAMA-80 (D1316): the scope notes, then the five fields in Tab order and MA-36. */
export function SustainableGrowthInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card sg-inputs" aria-labelledby="sg-inputs">
      <h3 id="sg-inputs">{t("sg.inputs")}</h3>
      <ul className="sg-note sg-assumptions">
        <li>{t("sg.assume.scope")}</li>
        <li>{t("sg.assume.units")}</li>
      </ul>
      <div className="sg-fields">
        {sustainableGrowthFields.map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("sg.sample")}
        </button>
      </div>
    </section>
  );
}
