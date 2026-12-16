import type {
  DividendPolicyField,
  DividendPolicyFieldCode,
} from "@erp/core/contracts/dividend-policy";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { DividendPolicyKey, DividendPolicyText } from "./dividend-policy-labels.ts";
import type { DividendPolicyState } from "./use-dividend-policy.ts";

type Shown = { state: DividendPolicyState; language: Language; t: DividendPolicyText };

const MAX_AMOUNT = "999999999.99";
const MAX_RATIO = "100.00";

/** The two input groups in Tab order (D1265 page). */
const groups = [
  ["dvp.group.plan", ["netIncome", "investmentRequirement", "targetEquityRatio"]],
  ["dvp.group.fixed", ["payoutRatio"]],
] as const satisfies readonly (readonly [DividendPolicyKey, readonly DividendPolicyField[]])[];

const isRatio = (field: DividendPolicyField) =>
  field === "targetEquityRatio" || field === "payoutRatio";

/** A field's problem; amounts run to 999,999,999.99 and ratios to 100.00. */
function issueText(
  field: DividendPolicyField,
  code: DividendPolicyFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("dvp.issue.required");
  if (code === "invalid") return t("dvp.issue.invalid");
  const max = isRatio(field) ? MAX_RATIO : MAX_AMOUNT;
  return t("dvp.issue.range", { min: "0", max: decimalText(max, language) });
}

export const fieldId = (field: DividendPolicyField) => `dvp-${field}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: DividendPolicyField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="dvp-field">
      <label htmlFor={id}>{t(`dvp.${field}`)}</label>
      <input
        id={id}
        inputMode="decimal"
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

/** FAMA-68 (D1265): the notes on the inputs, then the two groups in Tab order and MA-28. */
export function DividendPolicyInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card dvp-inputs" aria-labelledby="dvp-inputs">
      <h3 id="dvp-inputs">{t("dvp.inputs")}</h3>
      <ul className="dvp-note dvp-assumptions">
        <li>{t("dvp.assume.plan")}</li>
        <li>{t("dvp.assume.scope")}</li>
      </ul>
      {groups.map(([legend, fields]) => (
        <fieldset key={legend} className="dvp-group">
          <legend>{t(legend)}</legend>
          <div className="dvp-fields">
            {fields.map((field) => (
              <NumberInput key={field} {...shown} field={field} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("dvp.sample")}
        </button>
      </div>
    </section>
  );
}
