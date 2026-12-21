import {
  type LessorLeaseField,
  type LessorLeaseFieldCode,
  lessorLeaseFieldRange,
  lessorLeaseFieldWhole,
} from "@erp/core/contracts/lessor-lease";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { LessorLeaseText } from "./lessor-lease-labels.ts";
import type { LessorLeaseState } from "./use-lessor-lease.ts";

type Shown = { state: LessorLeaseState; language: Language; t: LessorLeaseText };

/** The two input groups and their fields, in Tab order: P, n, r, then U, L. */
const groups = [
  ["terms", ["rent", "periods", "ratePercent"]],
  ["asset", ["unguaranteedResidual", "usefulLife"]],
] as const satisfies readonly (readonly [string, readonly LessorLeaseField[]])[];

/** A field's problem; the bounds come from the core. */
function issueText(field: LessorLeaseField, code: LessorLeaseFieldCode, { language, t }: Shown) {
  if (code === "required") return t("ll.issue.required");
  if (code === "invalid")
    return t(lessorLeaseFieldWhole(field) ? "ll.issue.whole" : "ll.issue.invalid");
  const [min, max] = lessorLeaseFieldRange(field);
  return t("ll.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: LessorLeaseField) => `ll-${field}`;

/**
 * One labelled number input and its problem right below it, read out by `role="alert"`. Periods
 * take a numeric keyboard, the other fields a decimal one (FA-14's rule).
 */
function NumberInput({ field, ...shown }: Shown & { field: LessorLeaseField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="ll-field">
      <label htmlFor={id}>{t(`ll.${field}`)}</label>
      <input
        id={id}
        inputMode={lessorLeaseFieldWhole(field) ? "numeric" : "decimal"}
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

/** FAMA-75 (D1309): the scope notes, then the two groups in Tab order and FA-38. */
export function LessorLeaseInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card ll-inputs" aria-labelledby="ll-inputs">
      <h3 id="ll-inputs">{t("ll.inputs")}</h3>
      <ul className="ll-note ll-assumptions">
        <li>{t("ll.assume.scope")}</li>
        <li>{t("ll.assume.values")}</li>
        <li>{t("ll.assume.tests")}</li>
        <li>{t("ll.assume.measure")}</li>
      </ul>
      {groups.map(([group, fields]) => (
        <fieldset key={group} className="ll-group">
          <legend>{t(`ll.group.${group}`)}</legend>
          <div className="ll-fields">
            {fields.map((field) => (
              <NumberInput key={field} {...shown} field={field} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ll.sample")}
        </button>
      </div>
    </section>
  );
}
