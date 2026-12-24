import {
  type ContractCostsField,
  type ContractCostsFieldCode,
  contractCostsFieldGroups,
  contractCostsFieldRange,
  contractCostsFieldWhole,
} from "@erp/core/contracts/contract-costs";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ContractCostsText } from "./contract-costs-labels.ts";
import type { ContractCostsState } from "./use-contract-costs.ts";

type Shown = {
  state: ContractCostsState;
  language: Language;
  t: ContractCostsText;
};
type Group = keyof typeof contractCostsFieldGroups;

/** A field's problem; the bounds come from the core. */
function issueText(field: ContractCostsField, code: ContractCostsFieldCode, shown: Shown) {
  const { language, t } = shown;
  if (code === "required") return t("ccs.issue.required");
  if (code === "invalid")
    return t(contractCostsFieldWhole(field) ? "ccs.issue.whole" : "ccs.issue.invalid");
  const [min, max] = contractCostsFieldRange(field);
  return t("ccs.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: ContractCostsField) => `ccs-${field}`;

/**
 * One labelled input and its problem right below it, read out by `role="alert"`. The two month
 * counts take a numeric keyboard, the six amounts a decimal one.
 */
function ValueInput({ field, ...shown }: Shown & { field: ContractCostsField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="ccs-field">
      <label htmlFor={id}>{t(`ccs.${field}`)}</label>
      <input
        id={id}
        inputMode={contractCostsFieldWhole(field) ? "numeric" : "decimal"}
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
    <fieldset className="ccs-group">
      <legend>{shown.t(`ccs.group.${group}`)}</legend>
      <div className="ccs-fields">
        {contractCostsFieldGroups[group].map((field) => (
          <ValueInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/**
 * FAMA-96 (D1361): the eight inputs in Tab order — obtaining, fulfilling, then amortisation and
 * the impairment test — and FA-47.
 */
export function ContractCostsInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card ccs-inputs" aria-labelledby="ccs-inputs">
      <h3 id="ccs-inputs">{t("ccs.inputs")}</h3>
      <FieldGroup {...shown} group="obtain" />
      <FieldGroup {...shown} group="fulfil" />
      <FieldGroup {...shown} group="test" />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ccs.sample")}
        </button>
      </div>
    </section>
  );
}
