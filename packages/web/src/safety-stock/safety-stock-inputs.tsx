import {
  type SafetyStockField,
  type SafetyStockFieldCode,
  safetyStockCostFields,
  safetyStockFieldRange,
  safetyStockFieldWhole,
  safetyStockLevels,
} from "@erp/core/contracts/safety-stock";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SafetyStockText } from "./safety-stock-labels.ts";
import type { SafetyStockState } from "./use-safety-stock.ts";

type Shown = {
  state: SafetyStockState;
  language: Language;
  t: SafetyStockText;
};

/** A field's problem; the bounds come from the core. */
function issueText(field: SafetyStockField, code: SafetyStockFieldCode, { language, t }: Shown) {
  if (code === "required") return t("ss.issue.required");
  if (code === "invalid")
    return t(safetyStockFieldWhole(field) ? "ss.issue.whole" : "ss.issue.invalid");
  const [min, max] = safetyStockFieldRange(field);
  return t("ss.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: SafetyStockField) => `ss-${field}`;

/** One labelled value and its problem right below it, read out by `role="alert"`. */
function ValueInput({ field, ...shown }: Shown & { field: SafetyStockField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="ss-field">
      <label htmlFor={id}>{t(`ss.${field}`)}</label>
      <input
        id={id}
        inputMode={safetyStockFieldWhole(field) ? "numeric" : "decimal"}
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

/** The distribution's fields row by row: each demand level beside its probability. */
const levelFields = safetyStockLevels.flatMap(({ demand, probability }) => [demand, probability]);

const groups = [
  ["costs", safetyStockCostFields, "ss-fields"],
  ["levels", levelFields, "ss-fields ss-levels"],
] as const;

/** One group's fields under its heading. */
function FieldGroup({
  group,
  fields,
  className,
  ...shown
}: Shown & {
  group: (typeof groups)[number][0];
  fields: readonly SafetyStockField[];
  className: string;
}) {
  return (
    <fieldset className="ss-group">
      <legend>{shown.t(`ss.${group}`)}</legend>
      <div className={className}>
        {fields.map((field) => (
          <ValueInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-93 (D1348): the units note, then the orders and costs, the distribution and MA-43. */
export function SafetyStockInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card ss-inputs" aria-labelledby="ss-inputs">
      <h3 id="ss-inputs">{t("ss.inputs")}</h3>
      <p className="ss-note">{t("ss.assume.units")}</p>
      {groups.map(([group, fields, className]) => (
        <FieldGroup key={group} {...shown} group={group} fields={fields} className={className} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ss.sample")}
        </button>
      </div>
    </section>
  );
}
