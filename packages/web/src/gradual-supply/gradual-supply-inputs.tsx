import {
  type GradualSupplyField,
  type GradualSupplyFieldCode,
  type GradualSupplyFieldGroup,
  gradualSupplyFieldGroups,
  gradualSupplyFieldRange,
  gradualSupplyFieldWhole,
} from "@erp/core/contracts/gradual-supply";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { GradualSupplyText } from "./gradual-supply-labels.ts";
import type { GradualSupplyState } from "./use-gradual-supply.ts";

type Shown = {
  state: GradualSupplyState;
  language: Language;
  t: GradualSupplyText;
};

/** A field's problem; the bounds come from the core. */
function issueText(
  field: GradualSupplyField,
  code: GradualSupplyFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("gs.issue.required");
  if (code === "invalid")
    return t(gradualSupplyFieldWhole(field) ? "gs.issue.whole" : "gs.issue.invalid");
  const [min, max] = gradualSupplyFieldRange(field);
  return t("gs.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: GradualSupplyField) => `gs-${field}`;

/** One labelled value and its problem right below it, read out by `role="alert"`. */
function ValueInput({ field, ...shown }: Shown & { field: GradualSupplyField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="gs-field">
      <label htmlFor={id}>{t(`gs.${field}`)}</label>
      <input
        id={id}
        inputMode={gradualSupplyFieldWhole(field) ? "numeric" : "decimal"}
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

/** The three groups in Tab order: demand, then making, then buying. */
const groups = ["demand", "make", "buy"] as const satisfies readonly GradualSupplyFieldGroup[];

/** One group's fields under its heading. */
function FieldGroup({ group, ...shown }: Shown & { group: GradualSupplyFieldGroup }) {
  const fields: readonly GradualSupplyField[] = gradualSupplyFieldGroups[group];
  return (
    <fieldset className="gs-group">
      <legend>{shown.t(`gs.${group}`)}</legend>
      <div className="gs-fields">
        {fields.map((field) => (
          <ValueInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-95 (D1353): the units note, then demand, making, buying and MA-44. */
export function GradualSupplyInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card gs-inputs" aria-labelledby="gs-inputs">
      <h3 id="gs-inputs">{t("gs.inputs")}</h3>
      <p className="gs-note">{t("gs.assume.units")}</p>
      {groups.map((group) => (
        <FieldGroup key={group} {...shown} group={group} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("gs.sample")}
        </button>
      </div>
    </section>
  );
}
