import {
  type ProjectSensitivityField,
  type ProjectSensitivityFieldCode,
  projectSensitivityFieldRange,
  projectSensitivityFieldWhole,
  projectSensitivityFields,
} from "@erp/core/contracts/project-sensitivity";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ProjectSensitivityText } from "./project-sensitivity-labels.ts";
import type { ProjectSensitivityState } from "./use-project-sensitivity.ts";

type Shown = { state: ProjectSensitivityState; language: Language; t: ProjectSensitivityText };

/** A field's problem; the bounds come from the core. */
function issueText(
  field: ProjectSensitivityField,
  code: ProjectSensitivityFieldCode,
  shown: Shown,
) {
  const { language, t } = shown;
  if (code === "required") return t("pjs.issue.required");
  if (code === "invalid")
    return t(projectSensitivityFieldWhole(field) ? "pjs.issue.whole" : "pjs.issue.invalid");
  const [min, max] = projectSensitivityFieldRange(field);
  return t("pjs.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: ProjectSensitivityField) => `pjs-${field}`;

/**
 * One labelled input and its problem right below it, read out by `role="alert"`. The life and
 * the volume take a numeric keyboard, the other six a decimal one.
 */
function NumberInput({ field, ...shown }: Shown & { field: ProjectSensitivityField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="pjs-field">
      <label htmlFor={id}>{t(`pjs.${field}`)}</label>
      <input
        id={id}
        inputMode={projectSensitivityFieldWhole(field) ? "numeric" : "decimal"}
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

/** FAMA-87 (D1332): the scope notes, then the eight fields in Tab order and MA-40. */
export function ProjectSensitivityInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card pjs-inputs" aria-labelledby="pjs-inputs">
      <h3 id="pjs-inputs">{t("pjs.inputs")}</h3>
      <ul className="pjs-note pjs-assumptions">
        <li>{t("pjs.assume.scope")}</li>
        <li>{t("pjs.assume.units")}</li>
      </ul>
      <div className="pjs-fields">
        {projectSensitivityFields.map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("pjs.sample")}
        </button>
      </div>
    </section>
  );
}
