import {
  type SignificantFinancingFieldCode,
  type SignificantFinancingNumberField,
  significantFinancingFieldRange,
  significantFinancingFieldWhole,
  significantFinancingNumberFields,
  significantFinancingTimings,
} from "@erp/core/contracts/significant-financing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SignificantFinancingText } from "./significant-financing-labels.ts";
import type { SignificantFinancingState } from "./use-significant-financing.ts";

type Shown = {
  state: SignificantFinancingState;
  language: Language;
  t: SignificantFinancingText;
};

/** A number's problem; the bounds come from the core. */
function issueText(
  field: SignificantFinancingNumberField,
  code: SignificantFinancingFieldCode,
  shown: Shown,
) {
  const { language, t } = shown;
  if (code === "required") return t("sfc.issue.required");
  if (code === "invalid")
    return t(significantFinancingFieldWhole(field) ? "sfc.issue.whole" : "sfc.issue.invalid");
  const [min, max] = significantFinancingFieldRange(field);
  return t("sfc.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: string) => `sfc-${field}`;

/**
 * One labelled number and its problem right below it, read out by `role="alert"`. The interval
 * takes a numeric keyboard, the consideration and the rate a decimal one.
 */
function ValueInput({ field, ...shown }: Shown & { field: SignificantFinancingNumberField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="sfc-field">
      <label htmlFor={id}>{t(`sfc.${field}`)}</label>
      <input
        id={id}
        inputMode={significantFinancingFieldWhole(field) ? "numeric" : "decimal"}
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

/** FA-43's choice: one fieldset, two radios; Tab stops once and the arrow keys switch. */
function TimingChoice({ state, t }: Shown) {
  return (
    <fieldset className="sfc-timing">
      <legend>{t("sfc.timing")}</legend>
      {significantFinancingTimings.map((timing) => (
        <label key={timing} className="sfc-radio">
          <input
            type="radio"
            name="sfc-timing"
            value={timing}
            checked={state.form.timing === timing}
            onChange={() => state.setTiming(timing)}
          />
          {t(`sfc.timing.${timing}`)}
        </label>
      ))}
    </fieldset>
  );
}

/**
 * FAMA-98 (D1364): the payment timing, then the three numbers, in Tab order, and FA-48. Two
 * titled groups: "Payment" holds the choice, "Consideration and financing" the numbers.
 */
export function SignificantFinancingInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card sfc-inputs" aria-labelledby="sfc-inputs">
      <h3 id="sfc-inputs">{t("sfc.inputs")}</h3>
      <fieldset className="sfc-group">
        <legend>{t("sfc.group.payment")}</legend>
        <TimingChoice {...shown} />
      </fieldset>
      <fieldset className="sfc-group">
        <legend>{t("sfc.group.financing")}</legend>
        <div className="sfc-fields">
          {significantFinancingNumberFields.map((field) => (
            <ValueInput key={field} {...shown} field={field} />
          ))}
        </div>
      </fieldset>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("sfc.sample")}
        </button>
      </div>
    </section>
  );
}
