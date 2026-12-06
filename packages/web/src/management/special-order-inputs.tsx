import type { SpecialOrderField, SpecialOrderIssueCode } from "@erp/core/contracts/special-order";
import type { SpecialOrderKey, SpecialOrderText } from "./special-order-labels.ts";
import type { SpecialOrderState } from "./use-special-order.ts";

type Props = { state: SpecialOrderState; t: SpecialOrderText };

/** The two input blocks of D945's page: the regular business, then the special order. */
const blocks = [
  {
    key: "regular",
    fields: ["capacityUnits", "regularUnits", "regularPrice", "unitVariableCost", "fixedCost"],
  },
  { key: "order", fields: ["orderUnits", "orderPrice", "specificFixedCost"] },
] as const satisfies readonly { key: string; fields: readonly SpecialOrderField[] }[];

const unitFields: ReadonlySet<SpecialOrderField> = new Set([
  "capacityUnits",
  "regularUnits",
  "orderUnits",
]);

/** The message for a field's problem; "too large" names the bound of units or of amounts. */
function issueKey(field: SpecialOrderField, code: SpecialOrderIssueCode): SpecialOrderKey {
  if (code !== "too_large") return `specialOrder.issue.${code}`;
  return unitFields.has(field)
    ? "specialOrder.issue.too_large.units"
    : "specialOrder.issue.too_large.amount";
}

/** One labelled input with its problem right below it, read out by `role="alert"` (D945 AC3). */
function Field({ field, state, t }: Props & { field: SpecialOrderField }) {
  const id = `special-order-${field}`;
  const issueId = `${id}-issue`;
  const code = state.issues.get(field);
  const label = t(`specialOrder.field.${field}`);
  return (
    <div className="special-order-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-label={label}
        inputMode={unitFields.has(field) ? "numeric" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? issueId : undefined}
        value={state.inputs[field]}
        onChange={(event) => state.setField(field, event.target.value)}
      />
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {t(issueKey(field, code))}
        </span>
      )}
    </div>
  );
}

/** The eight fields in two blocks under the page's assumptions, and the MA-9 sample button. */
export function SpecialOrderInputs({ state, t }: Props) {
  return (
    <section className="card special-order-inputs" aria-labelledby="special-order-inputs">
      <h3 id="special-order-inputs">{t("specialOrder.inputs")}</h3>
      <p className="special-order-note">{t("specialOrder.assumptions")}</p>
      <div className="special-order-blocks">
        {blocks.map(({ key, fields }) => (
          <fieldset key={key} className="special-order-block">
            <legend>{t(`specialOrder.block.${key}`)}</legend>
            {fields.map((field) => (
              <Field key={field} field={field} state={state} t={t} />
            ))}
          </fieldset>
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("specialOrder.sample")}
        </button>
      </div>
    </section>
  );
}
