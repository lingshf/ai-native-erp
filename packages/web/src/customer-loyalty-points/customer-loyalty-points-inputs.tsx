import {
  type CustomerLoyaltyPointsField,
  type CustomerLoyaltyPointsFieldCode,
  customerLoyaltyPointsFieldGroups,
  customerLoyaltyPointsFieldRange,
  customerLoyaltyPointsFieldWhole,
} from "@erp/core/contracts/customer-loyalty-points";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { CustomerLoyaltyPointsText } from "./customer-loyalty-points-labels.ts";
import type { CustomerLoyaltyPointsState } from "./use-customer-loyalty-points.ts";

type Shown = {
  state: CustomerLoyaltyPointsState;
  language: Language;
  t: CustomerLoyaltyPointsText;
};
type Group = keyof typeof customerLoyaltyPointsFieldGroups;

/** A field's problem; the bounds come from the core. */
function issueText(
  field: CustomerLoyaltyPointsField,
  code: CustomerLoyaltyPointsFieldCode,
  shown: Shown,
) {
  const { language, t } = shown;
  if (code === "required") return t("clp.issue.required");
  if (code === "invalid")
    return t(customerLoyaltyPointsFieldWhole(field) ? "clp.issue.whole" : "clp.issue.invalid");
  const [min, max] = customerLoyaltyPointsFieldRange(field);
  return t("clp.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: CustomerLoyaltyPointsField) => `clp-${field}`;

/**
 * One labelled input and its problem right below it, read out by `role="alert"`. The three point
 * counts take a numeric keyboard, the five amounts and the rate a decimal one.
 */
function ValueInput({ field, ...shown }: Shown & { field: CustomerLoyaltyPointsField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="clp-field">
      <label htmlFor={id}>{t(`clp.${field}`)}</label>
      <input
        id={id}
        inputMode={customerLoyaltyPointsFieldWhole(field) ? "numeric" : "decimal"}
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

/** One titled group of fields, laid out side by side where they fit. */
function FieldGroup({ group, ...shown }: Shown & { group: Group }) {
  return (
    <fieldset className="clp-group">
      <legend>{shown.t(`clp.group.${group}`)}</legend>
      <div className="clp-fields">
        {customerLoyaltyPointsFieldGroups[group].map((field) => (
          <ValueInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-92 (D1347): the eight inputs in Tab order — the contract group, then redemption — and FA-45. */
export function CustomerLoyaltyPointsInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card clp-inputs" aria-labelledby="clp-inputs">
      <h3 id="clp-inputs">{t("clp.inputs")}</h3>
      <FieldGroup {...shown} group="contract" />
      <FieldGroup {...shown} group="redemption" />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("clp.sample")}
        </button>
      </div>
    </section>
  );
}
