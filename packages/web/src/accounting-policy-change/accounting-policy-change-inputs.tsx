import type {
  AccountingPolicyChangeField,
  AccountingPolicyChangeFieldCode,
} from "@erp/core/contracts/accounting-policy-change";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  AccountingPolicyChangeKey,
  AccountingPolicyChangeText,
} from "./accounting-policy-change-labels.ts";
import type { AccountingPolicyChangeState } from "./use-accounting-policy-change.ts";

type Shown = {
  state: AccountingPolicyChangeState;
  language: Language;
  t: AccountingPolicyChangeText;
};
type NumberField = Exclude<AccountingPolicyChangeField, "practicable">;

const MAX_AMOUNT = "999999999.99";
const MAX_RATE = "100.00";

/** The two input groups in Tab order (D1271 page); the practicability comes first. */
const groups = [
  [
    "apc.group.change",
    ["practicable", "earlierDifference", "priorDifference", "currentDifference"],
  ],
  ["apc.group.rates", ["taxRate", "reserveRate"]],
] as const satisfies readonly (readonly [
  AccountingPolicyChangeKey,
  readonly AccountingPolicyChangeField[],
])[];

/** A rate runs from 0; every other number is a signed difference (D1280 ①: the full keyboard). */
const isRate = (field: NumberField) => field === "taxRate" || field === "reserveRate";

/** A number field's problem; differences run from −999,999,999.99 and rates from 0. */
function issueText(field: NumberField, code: AccountingPolicyChangeFieldCode, shown: Shown) {
  const { language, t } = shown;
  if (code === "required") return t("apc.issue.required");
  if (code === "invalid") return t("apc.issue.invalid");
  const max = decimalText(isRate(field) ? MAX_RATE : MAX_AMOUNT, language);
  const min = isRate(field) ? "0" : decimalText(`-${MAX_AMOUNT}`, language);
  return t("apc.issue.range", { min, max });
}

export const fieldId = (field: AccountingPolicyChangeField) => `apc-${field}`;

/** The problem right below its field, read out by `role="alert"`. */
function Issue({ id, text }: { id: string; text: string }) {
  return (
    <span id={`${id}-issue`} className="ui-error-text" role="alert">
      {text}
    </span>
  );
}

/** The practicability: a native select with an unchosen first option (rule 24). */
function PracticableSelect({ state, t }: Shown) {
  const id = fieldId("practicable");
  const code = state.issues.get("practicable");
  return (
    <div className="apc-field">
      <label htmlFor={id}>{t("apc.practicable")}</label>
      <select
        id={id}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form.practicable}
        onChange={(event) => state.set("practicable", event.target.value)}
      >
        <option value="">{t("apc.practicable.choose")}</option>
        <option value="yes">{t("apc.practicable.yes")}</option>
        <option value="no">{t("apc.practicable.no")}</option>
      </select>
      {code && <Issue id={id} text={t("apc.issue.practicable")} />}
    </div>
  );
}

/** One labelled number input and its problem. */
function NumberInput({ field, ...shown }: Shown & { field: NumberField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="apc-field">
      <label htmlFor={id}>{t(`apc.${field}`)}</label>
      <input
        id={id}
        inputMode={isRate(field) ? "decimal" : "text"}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form[field]}
        onChange={(event) => state.set(field, event.target.value)}
      />
      {code && <Issue id={id} text={issueText(field, code, shown)} />}
    </div>
  );
}

/** FAMA-69 (D1271): the notes on the inputs, then the two groups in Tab order and FA-36. */
export function AccountingPolicyChangeInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card apc-inputs" aria-labelledby="apc-inputs">
      <h3 id="apc-inputs">{t("apc.inputs")}</h3>
      <ul className="apc-note apc-assumptions">
        <li>{t("apc.assume.change")}</li>
        <li>{t("apc.assume.method")}</li>
        <li>{t("apc.assume.tax")}</li>
      </ul>
      {groups.map(([legend, fields]) => (
        <fieldset key={legend} className="apc-group">
          <legend>{t(legend)}</legend>
          <div className="apc-fields">
            {fields.map((field) =>
              field === "practicable" ? (
                <PracticableSelect key={field} {...shown} />
              ) : (
                <NumberInput key={field} {...shown} field={field} />
              ),
            )}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("apc.sample")}
        </button>
      </div>
    </section>
  );
}
