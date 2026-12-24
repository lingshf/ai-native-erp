import {
  type SalesWithRightOfReturnField,
  type SalesWithRightOfReturnFieldCode,
  salesWithRightOfReturnFieldGroups,
  salesWithRightOfReturnFieldRange,
  salesWithRightOfReturnFieldWhole,
} from "@erp/core/contracts/sales-with-right-of-return";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SalesWithRightOfReturnText } from "./sales-with-right-of-return-labels.ts";
import type { SalesWithRightOfReturnState } from "./use-sales-with-right-of-return.ts";

type Shown = {
  state: SalesWithRightOfReturnState;
  language: Language;
  t: SalesWithRightOfReturnText;
};
type Group = keyof typeof salesWithRightOfReturnFieldGroups;

/** A field's problem; the bounds come from the core. */
function issueText(
  field: SalesWithRightOfReturnField,
  code: SalesWithRightOfReturnFieldCode,
  shown: Shown,
) {
  const { language, t } = shown;
  if (code === "required") return t("swr.issue.required");
  if (code === "invalid")
    return t(salesWithRightOfReturnFieldWhole(field) ? "swr.issue.whole" : "swr.issue.invalid");
  const [min, max] = salesWithRightOfReturnFieldRange(field);
  return t("swr.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: SalesWithRightOfReturnField) => `swr-${field}`;

/**
 * One labelled input and its problem right below it, read out by `role="alert"`. The two unit
 * counts take a numeric keyboard, the price, the cost and the two rates a decimal one.
 */
function ValueInput({ field, ...shown }: Shown & { field: SalesWithRightOfReturnField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="swr-field">
      <label htmlFor={id}>{t(`swr.${field}`)}</label>
      <input
        id={id}
        inputMode={salesWithRightOfReturnFieldWhole(field) ? "numeric" : "decimal"}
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
    <fieldset className="swr-group">
      <legend>{shown.t(`swr.group.${group}`)}</legend>
      <div className="swr-fields">
        {salesWithRightOfReturnFieldGroups[group].map((field) => (
          <ValueInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/**
 * FAMA-94 (D1352): the six inputs in Tab order — at sale, then the balance sheet date and the
 * return period end — and FA-46.
 */
export function SalesWithRightOfReturnInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card swr-inputs" aria-labelledby="swr-inputs">
      <h3 id="swr-inputs">{t("swr.inputs")}</h3>
      <FieldGroup {...shown} group="atSale" />
      <FieldGroup {...shown} group="afterSale" />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("swr.sample")}
        </button>
      </div>
    </section>
  );
}
