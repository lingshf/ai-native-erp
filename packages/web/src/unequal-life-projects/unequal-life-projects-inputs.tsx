import {
  type UnequalLifeProjectsField,
  type UnequalLifeProjectsFieldCode,
  type UnequalLifeProjectsFieldGroup,
  unequalLifeProjectsFieldGroups,
  unequalLifeProjectsFieldRange,
  unequalLifeProjectsFieldWhole,
} from "@erp/core/contracts/unequal-life-projects";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { UnequalLifeProjectsText } from "./unequal-life-projects-labels.ts";
import type { UnequalLifeProjectsState } from "./use-unequal-life-projects.ts";

type Shown = {
  state: UnequalLifeProjectsState;
  language: Language;
  t: UnequalLifeProjectsText;
};

/** A field's problem; the bounds come from the core. */
function issueText(
  field: UnequalLifeProjectsField,
  code: UnequalLifeProjectsFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("ulp.issue.required");
  if (code === "invalid")
    return t(unequalLifeProjectsFieldWhole(field) ? "ulp.issue.whole" : "ulp.issue.invalid");
  const [min, max] = unequalLifeProjectsFieldRange(field);
  return t("ulp.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: UnequalLifeProjectsField) => `ulp-${field}`;

/** One labelled value and its problem right below it, read out by `role="alert"`. */
function ValueInput({ field, ...shown }: Shown & { field: UnequalLifeProjectsField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="ulp-field">
      <label htmlFor={id}>{t(`ulp.${field}`)}</label>
      <input
        id={id}
        inputMode={unequalLifeProjectsFieldWhole(field) ? "numeric" : "decimal"}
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

/** The three groups in Tab order: project A, project B, then discounting. */
const groups = [
  "projectA",
  "projectB",
  "discounting",
] as const satisfies readonly UnequalLifeProjectsFieldGroup[];

/** One group's fields under its heading. */
function FieldGroup({ group, ...shown }: Shown & { group: UnequalLifeProjectsFieldGroup }) {
  const fields: readonly UnequalLifeProjectsField[] = unequalLifeProjectsFieldGroups[group];
  return (
    <fieldset className="ulp-group">
      <legend>{shown.t(`ulp.${group}`)}</legend>
      <div className="ulp-fields">
        {fields.map((field) => (
          <ValueInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-97 (D1362): the units note, then project A, project B, discounting and MA-45. */
export function UnequalLifeProjectsInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card ulp-inputs" aria-labelledby="ulp-inputs">
      <h3 id="ulp-inputs">{t("ulp.inputs")}</h3>
      <p className="ulp-note">{t("ulp.assume.units")}</p>
      {groups.map((group) => (
        <FieldGroup key={group} {...shown} group={group} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ulp.sample")}
        </button>
      </div>
    </section>
  );
}
