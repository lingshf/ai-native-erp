import {
  type CreditPolicyFieldCode,
  type CreditPolicyInput,
  type CreditPolicyPath,
  type CreditPolicyPlanInput,
  calculateCreditPolicy,
  creditPolicyFieldIssues,
  creditPolicyPlanFields,
  creditPolicyPlans,
  creditPolicySharedFields,
  hundredths,
} from "@erp/core/contracts/credit-policy";

// FAMA-60 (D1232): MA-25's form and what the page derives from it without React: the fields in
// Tab order, the business key and the issues by field. The form is the core's own input, so the
// page, the core and ✦ all read the same object.

/** A field as one string: a shared field's key, or "plan.key" (the core's path joined). */
export type CreditPolicyFieldKey = string;
export const fieldKeyOf = (path: CreditPolicyPath): CreditPolicyFieldKey => path.join(".");

/** Every field in Tab order (D1232): v, k, the current plan's six, then the proposed plan's. */
export const fieldPaths: readonly CreditPolicyPath[] = [
  ...creditPolicySharedFields.map((field): CreditPolicyPath => [field]),
  ...creditPolicyPlans.flatMap((plan) =>
    creditPolicyPlanFields.map((field): CreditPolicyPath => [plan, field]),
  ),
];

/** The text of the field at `path`. */
export function valueAt(form: CreditPolicyInput, path: CreditPolicyPath): string {
  if (path.length === 1) return form[path[0]];
  return form[path[0]][path[1]];
}

/** The form with the field at `path` set to `value`. */
export function withValue(
  form: CreditPolicyInput,
  path: CreditPolicyPath,
  value: string,
): CreditPolicyInput {
  if (path.length === 1) return { ...form, [path[0]]: value };
  const [plan, field] = path;
  return { ...form, [plan]: { ...form[plan], [field]: value } };
}

const emptyPlan: CreditPolicyPlanInput = {
  sales: "",
  collectionDays: "",
  badDebtRate: "",
  discountRate: "",
  discountShare: "",
  collectionCost: "",
};

/** A new page: every field empty. */
export const emptyForm: CreditPolicyInput = {
  variableCostRate: "",
  capitalCostRate: "",
  current: emptyPlan,
  proposed: emptyPlan,
};

/** Teaching sample MA-25 (FAMA-60), the same numbers as `@erp/core/textbook` `ma25Inputs`. */
export const ma25Form: CreditPolicyInput = {
  variableCostRate: "60.00",
  capitalCostRate: "12.00",
  current: {
    sales: "24000000.00",
    collectionDays: "30",
    badDebtRate: "2.00",
    discountRate: "0.00",
    discountShare: "0.00",
    collectionCost: "200000.00",
  },
  proposed: {
    sales: "30000000.00",
    collectionDays: "35",
    badDebtRate: "2.50",
    discountRate: "2.00",
    discountShare: "50.00",
    collectionCost: "300000.00",
  },
};

/**
 * One field as the stale rule sees it (D1232 a′): whether the core accepts it on its own, and its
 * normalised value. Text the format rule refuses stays as typed, so S "24000000.000" differs from
 * "24000000" while "024000000" and "24000000.00" are one value. Whole days read as hundredths too.
 */
function fieldState(value: string, code?: CreditPolicyFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  return [valid, `${hundredths(value)}`] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, form: CreditPolicyInput): string {
  const codes = new Map(
    creditPolicyFieldIssues(form).map(({ path, code }) => [fieldKeyOf(path), code]),
  );
  const states = fieldPaths.map((path) =>
    fieldState(valueAt(form, path), codes.get(fieldKeyOf(path))),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * field's problem. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: CreditPolicyInput) {
  const calculated = calculateCreditPolicy(form);
  const issues = new Map<CreditPolicyFieldKey, CreditPolicyFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues) {
    if (code !== "required") issues.set(fieldKeyOf(path), code);
  }
  return { calculated, issues };
}
