import {
  type WorkingCapitalFinancingField,
  type WorkingCapitalFinancingFieldCode,
  workingCapitalFinancingAssetFields,
  workingCapitalFinancingFieldRange,
  workingCapitalFinancingSourceFields,
} from "@erp/core/contracts/working-capital-financing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { WorkingCapitalFinancingText } from "./working-capital-financing-labels.ts";
import type { WorkingCapitalFinancingState } from "./use-working-capital-financing.ts";

type Shown = {
  state: WorkingCapitalFinancingState;
  language: Language;
  t: WorkingCapitalFinancingText;
};

/** A field's problem; the bounds come from the core. */
function issueText(
  field: WorkingCapitalFinancingField,
  code: WorkingCapitalFinancingFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("wcf.issue.required");
  if (code === "invalid") return t("wcf.issue.invalid");
  const [min, max] = workingCapitalFinancingFieldRange(field);
  return t("wcf.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: WorkingCapitalFinancingField) => `wcf-${field}`;

/** One labelled amount and its problem right below it, read out by `role="alert"`. */
function AmountInput({ field, ...shown }: Shown & { field: WorkingCapitalFinancingField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="wcf-field">
      <label htmlFor={id}>{t(`wcf.${field}`)}</label>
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

const groups = [
  ["assets", workingCapitalFinancingAssetFields],
  ["sources", workingCapitalFinancingSourceFields],
] as const;

/** One group's three amounts under its heading. */
function FieldGroup({
  group,
  fields,
  ...shown
}: Shown & { group: "assets" | "sources"; fields: readonly WorkingCapitalFinancingField[] }) {
  return (
    <fieldset className="wcf-group">
      <legend>{shown.t(`wcf.${group}`)}</legend>
      <div className="wcf-fields">
        {fields.map((field) => (
          <AmountInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-91 (D1341): the units note, then the assets' three fields, the sources' and MA-42. */
export function WorkingCapitalFinancingInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card wcf-inputs" aria-labelledby="wcf-inputs">
      <h3 id="wcf-inputs">{t("wcf.inputs")}</h3>
      <p className="wcf-note">{t("wcf.assume.units")}</p>
      {groups.map(([group, fields]) => (
        <FieldGroup key={group} {...shown} group={group} fields={fields} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("wcf.sample")}
        </button>
      </div>
    </section>
  );
}
