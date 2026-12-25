import {
  type CapitalStructureField,
  type CapitalStructureFieldCode,
  type CapitalStructureFieldGroup,
  capitalStructureFieldGroups,
  capitalStructureFieldRange,
} from "@erp/core/contracts/capital-structure";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { CapitalStructureText } from "./capital-structure-labels.ts";
import type { CapitalStructureState } from "./use-capital-structure.ts";

type Shown = {
  state: CapitalStructureState;
  language: Language;
  t: CapitalStructureText;
};

/** A field's problem; the bounds come from the core. */
function issueText(
  field: CapitalStructureField,
  code: CapitalStructureFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("csd.issue.required");
  if (code === "invalid") return t("csd.issue.invalid");
  const [min, max] = capitalStructureFieldRange(field);
  return t("csd.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: CapitalStructureField) => `csd-${field}`;

/** One labelled value and its problem right below it, read out by `role="alert"`. */
function ValueInput({ field, ...shown }: Shown & { field: CapitalStructureField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="csd-field">
      <label htmlFor={id}>{t(`csd.${field}`)}</label>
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

/** The four groups in Tab order: company and market, then plans 1 to 3. */
const groups = [
  "market",
  "plan1",
  "plan2",
  "plan3",
] as const satisfies readonly CapitalStructureFieldGroup[];

/** One group's fields under its heading. */
function FieldGroup({ group, ...shown }: Shown & { group: CapitalStructureFieldGroup }) {
  const fields: readonly CapitalStructureField[] = capitalStructureFieldGroups[group];
  return (
    <fieldset className="csd-group">
      <legend>{shown.t(`csd.${group}`)}</legend>
      <div className="csd-fields">
        {fields.map((field) => (
          <ValueInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-99 (D1365): the units note, then company and market, plans 1 to 3 and MA-46. */
export function CapitalStructureInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card csd-inputs" aria-labelledby="csd-inputs">
      <h3 id="csd-inputs">{t("csd.inputs")}</h3>
      <p className="csd-note">{t("csd.assume.units")}</p>
      {groups.map((group) => (
        <FieldGroup key={group} {...shown} group={group} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("csd.sample")}
        </button>
      </div>
    </section>
  );
}
