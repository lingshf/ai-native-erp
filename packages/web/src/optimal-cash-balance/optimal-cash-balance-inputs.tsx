import {
  type OptimalCashBalanceField,
  type OptimalCashBalanceFieldCode,
  optimalCashBalanceFields,
} from "@erp/core/contracts/optimal-cash-balance";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  OptimalCashBalanceKey,
  OptimalCashBalanceText,
} from "./optimal-cash-balance-labels.ts";
import type { OptimalCashBalanceState } from "./use-optimal-cash-balance.ts";

type Shown = { state: OptimalCashBalanceState; language: Language; t: OptimalCashBalanceText };
type Rule = { label: OptimalCashBalanceKey; bounds: readonly [string, string] };

const AMOUNT = "99999999999.99";
/** Each field's label and bounds (D1233 inputs table). */
const fieldRule = {
  cashRequirement: { label: "ocb.cashRequirement", bounds: ["0.01", AMOUNT] },
  conversionCost: { label: "ocb.conversionCost", bounds: ["0.01", "99999999.99"] },
  opportunityRate: { label: "ocb.opportunityRate", bounds: ["0.01", "100.00"] },
  currentBalance: { label: "ocb.currentBalance", bounds: ["0.01", AMOUNT] },
} as const satisfies Record<OptimalCashBalanceField, Rule>;

/** A field's problem; an empty field is never marked, it only hides the result. */
function issueText(
  [min, max]: Rule["bounds"],
  code: OptimalCashBalanceFieldCode,
  { language, t }: Pick<Shown, "language" | "t">,
) {
  if (code === "required") return t("ocb.issue.required");
  if (code === "invalid") return t("ocb.issue.invalid");
  return t("ocb.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: OptimalCashBalanceField) => `ocb-${field}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: OptimalCashBalanceField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const rule = fieldRule[field];
  const code = state.issues.get(field);
  return (
    <div className="ocb-field">
      <label htmlFor={id}>{t(rule.label)}</label>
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
          {issueText(rule.bounds, code, shown)}
        </span>
      )}
    </div>
  );
}

/** FAMA-61 (D1233): the four inputs in Tab order (T, F, K, C0) and MA-26. */
export function OptimalCashBalanceInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card ocb-inputs" aria-labelledby="ocb-inputs">
      <h3 id="ocb-inputs">{t("ocb.inputs")}</h3>
      <div className="ocb-fields">
        {optimalCashBalanceFields.map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ocb.sample")}
        </button>
      </div>
    </section>
  );
}
