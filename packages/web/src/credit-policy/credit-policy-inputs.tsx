import type {
  CreditPolicyFieldCode,
  CreditPolicyPath,
  CreditPolicyPlan,
  CreditPolicyPlanField,
  CreditPolicySharedField,
} from "@erp/core/contracts/credit-policy";
import {
  creditPolicyPlanFields,
  creditPolicyPlans,
  creditPolicySharedFields,
} from "@erp/core/contracts/credit-policy";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { fieldKeyOf, valueAt } from "./credit-policy-form.ts";
import type { CreditPolicyKey, CreditPolicyText } from "./credit-policy-labels.ts";
import type { CreditPolicyState } from "./use-credit-policy.ts";

type Shown = { state: CreditPolicyState; language: Language; t: CreditPolicyText };
type Rule = { label: CreditPolicyKey; bounds: readonly [string, string] };

const AMOUNT = "99999999999.99";
const PERCENT = ["0.00", "100.00"] as const;
/** Each field's label and bounds (D1232 inputs table). */
const fieldRule = {
  variableCostRate: { label: "cp.variableCostRate", bounds: PERCENT },
  capitalCostRate: { label: "cp.capitalCostRate", bounds: ["0.00", "50.00"] },
  sales: { label: "cp.sales", bounds: ["0.01", AMOUNT] },
  collectionDays: { label: "cp.collectionDays", bounds: ["1", "360"] },
  badDebtRate: { label: "cp.badDebtRate", bounds: PERCENT },
  discountRate: { label: "cp.discountRate", bounds: ["0.00", "10.00"] },
  discountShare: { label: "cp.discountShare", bounds: PERCENT },
  collectionCost: { label: "cp.collectionCost", bounds: ["0.00", AMOUNT] },
} as const satisfies Record<CreditPolicySharedField | CreditPolicyPlanField, Rule>;


/** A field's problem; an empty field is never marked, it only hides the result. */
function issueText(
  [min, max]: Rule["bounds"],
  code: CreditPolicyFieldCode,
  { language, t }: Pick<Shown, "language" | "t">,
) {
  if (code === "required") return t("cp.issue.required");
  if (code === "invalid") return t("cp.issue.invalid");
  if (code === "share_without_discount") return t("cp.issue.shareWithoutDiscount");
  return t("cp.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (path: CreditPolicyPath) => `cp-${path.join("-")}`;
const ruleOf = (path: CreditPolicyPath): Rule => fieldRule[path.length === 1 ? path[0] : path[1]];
const planTitle = {
  current: "cp.current",
  proposed: "cp.proposed",
} as const satisfies Record<CreditPolicyPlan, CreditPolicyKey>;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ path, ...shown }: Shown & { path: CreditPolicyPath }) {
  const { state, t } = shown;
  const id = fieldId(path);
  const rule = ruleOf(path);
  const code = state.issues.get(fieldKeyOf(path));
  return (
    <div className="cp-field">
      <label htmlFor={id}>{t(rule.label)}</label>
      <input
        id={id}
        inputMode="decimal"
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={valueAt(state.form, path)}
        onChange={(event) => state.set(path, event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(rule.bounds, code, shown)}
        </span>
      )}
    </div>
  );
}

/**
 * One plan's column of the "current / proposed" pair. The fields are one per row in both columns,
 * so the rows line up, while the DOM — and the Tab order — runs down a whole column first.
 */
function PlanColumn({ plan, ...shown }: Shown & { plan: CreditPolicyPlan }) {
  const titleId = `cp-group-${plan}`;
  return (
    <fieldset className="cp-group" aria-labelledby={titleId}>
      <h4 id={titleId}>{shown.t(planTitle[plan])}</h4>
      {creditPolicyPlanFields.map((field) => (
        <NumberInput key={field} {...shown} path={[plan, field]} />
      ))}
    </fieldset>
  );
}

/** FAMA-60 (D1232): the shared rates, both plans in Tab order and MA-25. */
export function CreditPolicyInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card cp-inputs" aria-labelledby="cp-inputs">
      <h3 id="cp-inputs">{t("cp.inputs")}</h3>
      <fieldset className="cp-group" aria-labelledby="cp-group-shared">
        <h4 id="cp-group-shared">{t("cp.shared")}</h4>
        <div className="cp-fields">
          {creditPolicySharedFields.map((field) => (
            <NumberInput key={field} {...shown} path={[field]} />
          ))}
        </div>
      </fieldset>
      <div className="cp-plans">
        {creditPolicyPlans.map((plan) => (
          <PlanColumn key={plan} {...shown} plan={plan} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("cp.sample")}
        </button>
      </div>
    </section>
  );
}
