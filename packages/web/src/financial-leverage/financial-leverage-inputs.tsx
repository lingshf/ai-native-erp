import type {
  FinancialLeverageField,
  FinancialLeverageFieldCode,
} from "@erp/core/contracts/financial-leverage";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { FinancialLeverageKey, FinancialLeverageText } from "./financial-leverage-labels.ts";
import type { FinancialLeverageState } from "./use-financial-leverage.ts";

type Shown = { state: FinancialLeverageState; language: Language; t: FinancialLeverageText };

/** The three input groups in Tab order (D1258 page). */
const groups = [
  ["flv.group.operating", ["contributionMargin", "fixedOperatingCost"]],
  ["flv.group.structure", ["existingInterest", "preferredDividend", "taxRate", "existingShares"]],
  ["flv.group.financing", ["newShares", "newInterest"]],
] as const satisfies readonly (readonly [
  FinancialLeverageKey,
  readonly FinancialLeverageField[],
])[];

const AMOUNT = ["0", "999999999.99"] as const;
const POSITIVE_AMOUNT = ["0.01", "999999999.99"] as const;
const SHARES = ["1", "9999999999"] as const;
/** Each field's range as the page states it (D1258 inputs table). */
const ranges: Record<FinancialLeverageField, readonly [string, string]> = {
  contributionMargin: POSITIVE_AMOUNT,
  fixedOperatingCost: AMOUNT,
  existingInterest: AMOUNT,
  preferredDividend: AMOUNT,
  taxRate: ["0", "99.99"],
  existingShares: SHARES,
  newShares: SHARES,
  newInterest: POSITIVE_AMOUNT,
};
const isShares = (field: FinancialLeverageField) => ranges[field] === SHARES;

/** A field's problem; shares are whole numbers, every other field a decimal. */
function issueText(
  field: FinancialLeverageField,
  code: FinancialLeverageFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("flv.issue.required");
  if (code === "invalid") return t(isShares(field) ? "flv.issue.shares" : "flv.issue.invalid");
  const [min, max] = ranges[field];
  return t("flv.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: FinancialLeverageField) => `flv-${field}`;

/** One labelled input and its problem right below it, read out by `role="alert"`. */
function FieldInput({ field, ...shown }: Shown & { field: FinancialLeverageField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="flv-field">
      <label htmlFor={id}>{t(`flv.${field}`)}</label>
      <input
        id={id}
        inputMode={isShares(field) ? "numeric" : "decimal"}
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

/** FAMA-65 (D1258): the two notes on the plans, then the three groups of inputs in Tab order and MA-27. */
export function FinancialLeverageInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card flv-inputs" aria-labelledby="flv-inputs">
      <h3 id="flv-inputs">{t("flv.inputs")}</h3>
      <ul className="flv-note flv-assumptions">
        <li>{t("flv.assume.plans")}</li>
        <li>{t("flv.assume.preferred")}</li>
      </ul>
      {groups.map(([legend, fields]) => (
        <fieldset key={legend} className="flv-group">
          <legend>{t(legend)}</legend>
          <div className="flv-fields">
            {fields.map((field) => (
              <FieldInput key={field} {...shown} field={field} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("flv.sample")}
        </button>
      </div>
    </section>
  );
}
