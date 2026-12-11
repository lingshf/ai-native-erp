import type {
  EconomicOrderQuantityField,
  EconomicOrderQuantityFieldCode,
} from "@erp/core/contracts/economic-order-quantity";
import type { EoqKey, EoqText } from "./economic-order-quantity-labels.ts";
import type { EconomicOrderQuantityState } from "./use-economic-order-quantity.ts";

type Shown = { state: EconomicOrderQuantityState; t: EoqText };

const costFields: readonly EconomicOrderQuantityField[] = ["orderCost", "holdingCost"];

/** Each field's bounds for "out of range": counts, costs and the three day or stock fields. */
const outOfRange: Record<EconomicOrderQuantityField, EoqKey> = {
  demand: "eoq.issue.out_of_range.count",
  orderCost: "eoq.issue.out_of_range.cost",
  holdingCost: "eoq.issue.out_of_range.cost",
  workingDays: "eoq.issue.out_of_range.workingDays",
  leadDays: "eoq.issue.out_of_range.leadDays",
  safetyStock: "eoq.issue.out_of_range.safetyStock",
  customQuantity: "eoq.issue.out_of_range.count",
};

/** A field's problem; "out of range" and "too large" name the field's own bounds. */
function issueText(
  field: EconomicOrderQuantityField,
  code: EconomicOrderQuantityFieldCode,
  t: EoqText,
) {
  if (code === "out_of_range") return t(outOfRange[field]);
  if (code === "too_large" && costFields.includes(field)) return t("eoq.issue.too_large.cost");
  return t(`eoq.issue.${code}`);
}

/** One labelled input, e.g. `eoq-leadDays`, and its problem right below it, read out by `role="alert"`. */
function FieldInput({ field, state, t }: Shown & { field: EconomicOrderQuantityField }) {
  const id = `eoq-${field}`;
  const code = state.issues.get(field);
  return (
    <div className="eoq-field">
      <label htmlFor={id}>{t(`eoq.field.${field}`)}</label>
      <input
        id={id}
        inputMode={costFields.includes(field) ? "decimal" : "numeric"}
        required={field !== "customQuantity"}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.input[field]}
        onChange={(event) => state.setField(field, event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(field, code, t)}
        </span>
      )}
    </div>
  );
}

/** The form's three groups in the order of the core input; each field is listed once. */
const groups = [
  ["costs", ["demand", "orderCost", "holdingCost"]],
  ["lead", ["workingDays", "leadDays", "safetyStock"]],
  ["custom", ["customQuantity"]],
] as const;

/** FAMA-49 (D1142 ②): demand and costs, lead time and safety stock, an optional custom size; MA-20. */
export function EconomicOrderQuantityInputsCard({ state, t }: Shown) {
  return (
    <section className="card eoq-inputs" aria-labelledby="eoq-inputs">
      <h3 id="eoq-inputs">{t("eoq.inputs")}</h3>
      {groups.map(([group, fields]) => (
        <section key={group} className="eoq-group" aria-labelledby={`eoq-group-${group}`}>
          <h4 id={`eoq-group-${group}`}>{t(`eoq.group.${group}`)}</h4>
          {fields.map((field) => (
            <FieldInput key={field} field={field} state={state} t={t} />
          ))}
        </section>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("eoq.sample")}
        </button>
      </div>
    </section>
  );
}
