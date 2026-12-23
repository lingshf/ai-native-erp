import {
  type EquityMethodTransitionField,
  type EquityMethodTransitionFieldCode,
  equityMethodTransitionFieldRange,
} from "@erp/core/contracts/equity-method-transition";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { EquityMethodTransitionText } from "./equity-method-transition-labels.ts";
import type { EquityMethodTransitionState } from "./use-equity-method-transition.ts";

type Shown = {
  state: EquityMethodTransitionState;
  language: Language;
  t: EquityMethodTransitionText;
};

/** The four groups and their fields, together the core's Tab order. */
const groups = {
  original: ["originalCost", "originalPercent", "acquisitionFairNetAssets"],
  disposal: ["disposedPercent", "disposalProceeds"],
  investee: ["priorProfit", "priorDividends", "currentProfit", "ociChange"],
  retained: ["reserveRate"],
} as const satisfies Record<string, readonly EquityMethodTransitionField[]>;

type Group = keyof typeof groups;

/** A value's problem; the bounds come from the core. */
function issueText(
  field: EquityMethodTransitionField,
  code: EquityMethodTransitionFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("emt.issue.required");
  if (code === "invalid") return t("emt.issue.invalid");
  const [min, max] = equityMethodTransitionFieldRange(field);
  return t("emt.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: string) => `emt-${field}`;

/** One labelled value with a decimal keyboard and its problem, read out by `role="alert"`. */
function ValueInput({ field, ...shown }: Shown & { field: EquityMethodTransitionField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="emt-field">
      <label htmlFor={id}>{t(`emt.${field}`)}</label>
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

/** One group: its title, then its values. */
function FieldGroup({ group, ...shown }: Shown & { group: Group }) {
  return (
    <fieldset className="emt-group">
      <legend>{shown.t(`emt.group.${group}`)}</legend>
      <div className="emt-fields">
        {groups[group].map((field) => (
          <ValueInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-86 (D1331): the ten values in four groups in Tab order, and FA-42. */
export function EquityMethodTransitionInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card emt-inputs" aria-labelledby="emt-inputs">
      <h3 id="emt-inputs">{t("emt.inputs")}</h3>
      {(Object.keys(groups) as Group[]).map((group) => (
        <FieldGroup key={group} {...shown} group={group} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("emt.sample")}
        </button>
      </div>
    </section>
  );
}
