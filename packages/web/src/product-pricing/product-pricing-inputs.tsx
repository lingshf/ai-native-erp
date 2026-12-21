import {
  type ProductPricingField,
  type ProductPricingFieldCode,
  productPricingFieldRange,
  productPricingFieldWhole,
} from "@erp/core/contracts/product-pricing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ProductPricingText } from "./product-pricing-labels.ts";
import type { ProductPricingState } from "./use-product-pricing.ts";

type Shown = { state: ProductPricingState; language: Language; t: ProductPricingText };

/** The three input groups and their fields, in Tab order. */
const groups = [
  [
    "unitCost",
    ["directMaterials", "directLabour", "variableOverhead", "fixedOverhead", "quantity"],
  ],
  ["costPlus", ["fullCostMarkup", "variableCostMarkup"]],
  ["targetCosting", ["targetPrice", "targetMargin"]],
] as const satisfies readonly (readonly [string, readonly ProductPricingField[]])[];

/** A field's problem; the bounds come from the core. */
function issueText(
  field: ProductPricingField,
  code: ProductPricingFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("pp.issue.required");
  if (code === "invalid")
    return t(productPricingFieldWhole(field) ? "pp.issue.invalidWhole" : "pp.issue.invalid");
  const [min, max] = productPricingFieldRange(field);
  return t("pp.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: ProductPricingField) => `pp-${field}`;

/**
 * One labelled number input and its problem right below it, read out by `role="alert"`. The units
 * produced take a numeric keypad; every other field a decimal one.
 */
function NumberInput({ field, ...shown }: Shown & { field: ProductPricingField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="pp-field">
      <label htmlFor={id}>{t(`pp.${field}`)}</label>
      <input
        id={id}
        inputMode={productPricingFieldWhole(field) ? "numeric" : "decimal"}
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

/** FAMA-76 (D1310): the scope notes, then the three groups in Tab order and MA-33. */
export function ProductPricingInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card pp-inputs" aria-labelledby="pp-inputs">
      <h3 id="pp-inputs">{t("pp.inputs")}</h3>
      <ul className="pp-note pp-assumptions">
        <li>{t("pp.assume.scope")}</li>
        <li>{t("pp.assume.cost")}</li>
        <li>{t("pp.assume.markup")}</li>
        <li>{t("pp.assume.target")}</li>
        <li>{t("pp.assume.excluded")}</li>
      </ul>
      {groups.map(([group, fields]) => (
        <fieldset key={group} className="pp-group">
          <legend>{t(`pp.group.${group}`)}</legend>
          <div className="pp-fields">
            {fields.map((field) => (
              <NumberInput key={field} {...shown} field={field} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("pp.sample")}
        </button>
      </div>
    </section>
  );
}
