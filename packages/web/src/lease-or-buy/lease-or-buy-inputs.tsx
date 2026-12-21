import {
  type LeaseOrBuyField,
  type LeaseOrBuyFieldCode,
  leaseOrBuyFieldRange,
  leaseOrBuyFieldWhole,
} from "@erp/core/contracts/lease-or-buy";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { LeaseOrBuyText } from "./lease-or-buy-labels.ts";
import type { LeaseOrBuyState } from "./use-lease-or-buy.ts";

type Shown = { state: LeaseOrBuyState; language: Language; t: LeaseOrBuyText };

/** The three input groups and their fields, in Tab order: P, T, n, then L, R, then t, rd, rp. */
const groups = [
  ["asset", ["purchaseCost", "taxLife", "leaseTerm"]],
  ["cash", ["annualRent", "residualProceeds"]],
  ["rates", ["taxRate", "borrowingRate", "residualRate"]],
] as const satisfies readonly (readonly [string, readonly LeaseOrBuyField[]])[];

/** A field's problem; the bounds come from the core. */
function issueText(field: LeaseOrBuyField, code: LeaseOrBuyFieldCode, { language, t }: Shown) {
  if (code === "required") return t("lb.issue.required");
  if (code === "invalid")
    return t(leaseOrBuyFieldWhole(field) ? "lb.issue.invalidWhole" : "lb.issue.invalid");
  const [min, max] = leaseOrBuyFieldRange(field);
  return t("lb.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: LeaseOrBuyField) => `lb-${field}`;

/**
 * One labelled number input and its problem right below it, read out by `role="alert"`. The two
 * lives take a numeric keypad; every other field a decimal one.
 */
function NumberInput({ field, ...shown }: Shown & { field: LeaseOrBuyField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="lb-field">
      <label htmlFor={id}>{t(`lb.${field}`)}</label>
      <input
        id={id}
        inputMode={leaseOrBuyFieldWhole(field) ? "numeric" : "decimal"}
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

/** FAMA-77 (D1311): the scope note, then the three groups in Tab order and MA-34. */
export function LeaseOrBuyInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card lb-inputs" aria-labelledby="lb-inputs">
      <h3 id="lb-inputs">{t("lb.inputs")}</h3>
      <p className="lb-scope">{t("lb.assume.scope")}</p>
      {groups.map(([group, fields]) => (
        <fieldset key={group} className="lb-group">
          <legend>{t(`lb.group.${group}`)}</legend>
          <div className="lb-fields">
            {fields.map((field) => (
              <NumberInput key={field} {...shown} field={field} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("lb.sample")}
        </button>
      </div>
    </section>
  );
}
