import {
  type VariableConsiderationFieldCode,
  type VariableConsiderationMethod,
  type VariableConsiderationNumberField,
  variableConsiderationFieldRange,
  variableConsiderationMethods,
  variableConsiderationOutcomes,
} from "@erp/core/contracts/variable-consideration";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  VariableConsiderationKey,
  VariableConsiderationText,
} from "./variable-consideration-labels.ts";
import type { VariableConsiderationState } from "./use-variable-consideration.ts";

type Shown = {
  state: VariableConsiderationState;
  language: Language;
  t: VariableConsiderationText;
};

/** A value's problem; the bounds come from the core. */
function issueText(
  field: VariableConsiderationNumberField,
  code: VariableConsiderationFieldCode,
  shown: Shown,
) {
  const { language, t } = shown;
  if (code === "required") return t("vc.issue.required");
  if (code === "invalid") return t("vc.issue.invalid");
  const [min, max] = variableConsiderationFieldRange(field);
  return t("vc.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: string) => `vc-${field}`;

/** The outcome groups with their titles, outcome 1 first. */
const outcomeGroups = [
  { title: "vc.outcome1", ...variableConsiderationOutcomes[0] },
  { title: "vc.outcome2", ...variableConsiderationOutcomes[1] },
  { title: "vc.outcome3", ...variableConsiderationOutcomes[2] },
] as const;

type ValueProps = Shown & {
  field: VariableConsiderationNumberField;
  label: VariableConsiderationKey;
};

/** One labelled value with a decimal keyboard and its problem, read out by `role="alert"`. */
function ValueInput({ field, label, ...shown }: ValueProps) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="vc-field">
      <label htmlFor={id}>{t(label)}</label>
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

/**
 * One outcome's group: its amount and probability on one row. The three probabilities share the
 * visible label; reasons and errors name them with the outcome's ordinal (`vc.probabilityN`).
 */
function OutcomeGroup({ group, ...shown }: Shown & { group: (typeof outcomeGroups)[number] }) {
  const { title, amount, probability } = group;
  return (
    <fieldset className="vc-group">
      <legend>{shown.t(title)}</legend>
      <div className="vc-fields">
        <ValueInput {...shown} field={amount} label={`vc.${amount}`} />
        <ValueInput {...shown} field={probability} label="vc.probability" />
      </div>
    </fieldset>
  );
}

/**
 * The method: a native select as FA-40's, switched with the arrow keys. It always holds one of
 * its two options, so it has no problem to show.
 */
function MethodSelect({ state, t }: Shown) {
  const id = fieldId("method");
  return (
    <div className="vc-field">
      <label htmlFor={id}>{t("vc.method")}</label>
      <select
        id={id}
        value={state.form.method}
        onChange={(event) => state.setMethod(event.target.value as VariableConsiderationMethod)}
      >
        {variableConsiderationMethods.map((method) => (
          <option key={method} value={method}>
            {t(`vc.method.${method}`)}
          </option>
        ))}
      </select>
    </div>
  );
}

/** FAMA-90 (D1340): the nine inputs in Tab order — F, three outcomes, the method, C — and FA-44. */
export function VariableConsiderationInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card vc-inputs" aria-labelledby="vc-inputs">
      <h3 id="vc-inputs">{t("vc.inputs")}</h3>
      <ValueInput {...shown} field="fixedConsideration" label="vc.fixedConsideration" />
      {outcomeGroups.map((group) => (
        <OutcomeGroup key={group.title} {...shown} group={group} />
      ))}
      <MethodSelect {...shown} />
      <ValueInput {...shown} field="constraintAmount" label="vc.constraintAmount" />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("vc.sample")}
        </button>
      </div>
    </section>
  );
}
