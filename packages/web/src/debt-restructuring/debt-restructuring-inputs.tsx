import {
  type DebtRestructuringField,
  type DebtRestructuringFieldCode,
  debtRestructuringMethods,
} from "@erp/core/contracts/debt-restructuring";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { shownFields } from "./debt-restructuring-form.ts";
import type { DebtRestructuringKey, DebtRestructuringText } from "./debt-restructuring-labels.ts";
import type { DebtRestructuringState } from "./use-debt-restructuring.ts";

type Shown = { state: DebtRestructuringState; language: Language; t: DebtRestructuringText };
type Rule = {
  label: DebtRestructuringKey;
  kind: "amount" | "count";
  bounds: readonly [string, string];
};

const AMOUNT = "999999999.99";
/** Each field's label, kind and bounds (D1225 inputs table). */
const fieldRule = {
  balance: { label: "dr.balance", kind: "amount", bounds: ["0.01", AMOUNT] },
  allowance: { label: "dr.allowance", kind: "amount", bounds: ["0.00", AMOUNT] },
  fairValue: { label: "dr.fairValue", kind: "amount", bounds: ["0.01", AMOUNT] },
  fees: { label: "dr.fees", kind: "amount", bounds: ["0.00", "99999999.99"] },
  inventoryCarrying: { label: "dr.inventoryCarrying", kind: "amount", bounds: ["0.01", AMOUNT] },
  shares: { label: "dr.shares", kind: "count", bounds: ["1", "1000000000"] },
  parValue: { label: "dr.parValue", kind: "amount", bounds: ["0.01", "100.00"] },
  sharePrice: { label: "dr.sharePrice", kind: "amount", bounds: ["0.01", "99999.99"] },
} as const satisfies Record<DebtRestructuringField, Rule>;

const claimFields = ["balance", "allowance", "fairValue", "fees"] as const;

/** The cross-field codes' words; the field's own codes are worded by `issueText`. */
const crossFieldWords = {
  allowance_over_balance: "dr.issue.allowanceOverBalance",
  fair_value_over_balance: "dr.issue.fairValueOverBalance",
  premium_negative: "dr.issue.premiumNegative",
} as const satisfies Partial<Record<DebtRestructuringFieldCode, DebtRestructuringKey>>;

/** A field's problem; an empty field is never marked, it only hides the result. */
function issueText(rule: Rule, code: DebtRestructuringFieldCode, { language, t }: Shown) {
  if (code === "required") return t("dr.issue.required");
  if (code === "invalid")
    return t(rule.kind === "amount" ? "dr.issue.invalidAmount" : "dr.issue.invalidCount");
  if (code !== "out_of_range") return t(crossFieldWords[code]);
  const [min, max] = rule.bounds;
  return t("dr.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: DebtRestructuringField) => `dr-${field}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: DebtRestructuringField }) {
  const { state, t } = shown;
  const rule = fieldRule[field];
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="dr-field">
      <label htmlFor={id}>{t(rule.label)}</label>
      <input
        id={id}
        inputMode={rule.kind === "amount" ? "decimal" : "numeric"}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form[field]}
        onChange={(event) => state.set(field, event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(rule, code, shown)}
        </span>
      )}
    </div>
  );
}

/** One group of inputs under its title. */
function FieldGroup({
  title,
  fields,
  ...shown
}: Shown & { title: DebtRestructuringKey; fields: readonly DebtRestructuringField[] }) {
  const titleId = `${title.replace(".", "-")}-group`;
  return (
    <fieldset className="dr-group" aria-labelledby={titleId}>
      <h4 id={titleId}>{shown.t(title)}</h4>
      <div className="dr-fields">
        {fields.map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** The method: one radio group, so Tab stops once and the arrow keys move between the two. */
function MethodGroup({ state, t }: Shown) {
  return (
    <fieldset className="dr-group dr-method">
      <legend>{t("dr.method")}</legend>
      {debtRestructuringMethods.map((method) => (
        <label key={method} className="dr-radio">
          <input
            type="radio"
            name="dr-method"
            value={method}
            checked={state.form.method === method}
            onChange={() => state.setMethod(method)}
          />
          {t(`dr.method.${method}`)}
        </label>
      ))}
    </fieldset>
  );
}

/** FAMA-59 (D1225): the fixed notes, the method, the claim and debtor groups, then FA-30. */
export function DebtRestructuringInputsCard(shown: Shown) {
  const { state, t } = shown;
  const debtorFields = shownFields(state.form).slice(claimFields.length);
  return (
    <section className="card dr-inputs" aria-labelledby="dr-inputs">
      <h3 id="dr-inputs">{t("dr.inputs")}</h3>
      <ul className="dr-note dr-assumptions">
        <li>{t("dr.assume.scope")}</li>
        <li>{t("dr.assume.fairValues")}</li>
        <li>{t("dr.assume.vat")}</li>
      </ul>
      <MethodGroup {...shown} />
      <FieldGroup {...shown} title="dr.claim" fields={claimFields} />
      <FieldGroup {...shown} title="dr.debtorGroup" fields={debtorFields} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("dr.sample")}
        </button>
      </div>
    </section>
  );
}
