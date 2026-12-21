import {
  type EnterpriseValuationField,
  type EnterpriseValuationFieldCode,
  enterpriseValuationFieldRange,
  enterpriseValuationFieldSigned,
} from "@erp/core/contracts/enterprise-valuation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { EnterpriseValuationText } from "./enterprise-valuation-labels.ts";
import type { EnterpriseValuationState } from "./use-enterprise-valuation.ts";

type Shown = { state: EnterpriseValuationState; language: Language; t: EnterpriseValuationText };

/** The two input groups and their fields, in Tab order. */
const groups = [
  ["forecast", ["fcf1", "fcf2", "fcf3"]],
  ["discount", ["wacc", "growthRate", "netDebt"]],
] as const satisfies readonly (readonly [string, readonly EnterpriseValuationField[]])[];

/** A field's problem; the bounds come from the core. */
function issueText(
  field: EnterpriseValuationField,
  code: EnterpriseValuationFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("ev.issue.required");
  if (code === "invalid") return t("ev.issue.invalid");
  const [min, max] = enterpriseValuationFieldRange(field);
  return t("ev.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: EnterpriseValuationField) => `ev-${field}`;

/**
 * One labelled number input and its problem right below it, read out by `role="alert"`. A field
 * that may be negative takes text, so a phone keyboard offers the minus sign (D1280 ①).
 */
function NumberInput({ field, ...shown }: Shown & { field: EnterpriseValuationField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="ev-field">
      <label htmlFor={id}>{t(`ev.${field}`)}</label>
      <input
        id={id}
        inputMode={enterpriseValuationFieldSigned(field) ? "text" : "decimal"}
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

/** FAMA-73 (D1299): the scope notes, then the two groups in Tab order and MA-32. */
export function EnterpriseValuationInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card ev-inputs" aria-labelledby="ev-inputs">
      <h3 id="ev-inputs">{t("ev.inputs")}</h3>
      <ul className="ev-note ev-assumptions">
        <li>{t("ev.assume.scope")}</li>
        <li>{t("ev.assume.entity")}</li>
        <li>{t("ev.assume.equity")}</li>
        <li>{t("ev.assume.excluded")}</li>
      </ul>
      {groups.map(([group, fields]) => (
        <fieldset key={group} className="ev-group">
          <legend>{t(`ev.group.${group}`)}</legend>
          <div className="ev-fields">
            {fields.map((field) => (
              <NumberInput key={field} {...shown} field={field} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ev.sample")}
        </button>
      </div>
    </section>
  );
}
