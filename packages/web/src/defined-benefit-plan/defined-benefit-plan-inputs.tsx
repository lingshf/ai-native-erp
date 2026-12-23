import {
  type DefinedBenefitPlanField,
  type DefinedBenefitPlanFieldCode,
  definedBenefitPlanFieldRange,
} from "@erp/core/contracts/defined-benefit-plan";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { DefinedBenefitPlanText } from "./defined-benefit-plan-labels.ts";
import type { DefinedBenefitPlanState } from "./use-defined-benefit-plan.ts";

type Shown = {
  state: DefinedBenefitPlanState;
  language: Language;
  t: DefinedBenefitPlanText;
};

/** The three groups and their fields, together the core's Tab order. */
const groups = {
  opening: ["openingObligation", "openingAssets", "discountRate"],
  period: ["currentServiceCost", "contributions", "benefitsPaid"],
  closing: ["closingObligation", "closingAssets"],
} as const satisfies Record<string, readonly DefinedBenefitPlanField[]>;

type Group = keyof typeof groups;

/** An amount's problem; the bounds come from the core. */
function issueText(
  field: DefinedBenefitPlanField,
  code: DefinedBenefitPlanFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("dbp.issue.required");
  if (code === "invalid") return t("dbp.issue.invalid");
  const [min, max] = definedBenefitPlanFieldRange(field);
  return t("dbp.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: string) => `dbp-${field}`;

/** One labelled amount with a decimal keyboard and its problem, read out by `role="alert"`. */
function AmountInput({ field, ...shown }: Shown & { field: DefinedBenefitPlanField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="dbp-field">
      <label htmlFor={id}>{t(`dbp.${field}`)}</label>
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

/** One group: its title, then its amounts. */
function FieldGroup({ group, ...shown }: Shown & { group: Group }) {
  return (
    <fieldset className="dbp-group">
      <legend>{shown.t(`dbp.group.${group}`)}</legend>
      <div className="dbp-fields">
        {groups[group].map((field) => (
          <AmountInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-84 (D1326): the opening, period and closing amounts in Tab order, and FA-41. */
export function DefinedBenefitPlanInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card dbp-inputs" aria-labelledby="dbp-inputs">
      <h3 id="dbp-inputs">{t("dbp.inputs")}</h3>
      {(Object.keys(groups) as Group[]).map((group) => (
        <FieldGroup key={group} {...shown} group={group} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("dbp.sample")}
        </button>
      </div>
    </section>
  );
}
