import {
  calculateOptimalCashBalance,
  hundredths,
  type OptimalCashBalanceField,
  type OptimalCashBalanceFieldCode,
  type OptimalCashBalanceInput,
  optimalCashBalanceFieldIssues,
  optimalCashBalanceFields,
} from "@erp/core/contracts/optimal-cash-balance";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

// FAMA-61 (D1233): MA-26's form, calculated in the browser as it is typed with the same core
// function the `optimalCashBalance` scope runs on the server — once per render, here, the
// result's owner (S62 rule 30). The form is the core's own input and holds the trimmed text, so
// the page, the core and ✦ all read the same object.

const SAMPLE = "MA-26";

/** A new page: every field empty. */
const emptyForm: OptimalCashBalanceInput = {
  cashRequirement: "",
  conversionCost: "",
  opportunityRate: "",
  currentBalance: "",
};

/** Teaching sample MA-26, the same numbers as `@erp/core/textbook` `ma26Inputs`. */
const ma26Form: OptimalCashBalanceInput = {
  cashRequirement: "360000.00",
  conversionCost: "300.00",
  opportunityRate: "6.00",
  currentBalance: "100000.00",
};

/**
 * One field as the stale rule sees it (D1233 a′): whether the core accepts it on its own, and its
 * value in cents or 0.01 percent. Text the format rule refuses stays as typed, so T "360000.000"
 * differs from "360000" while "0360000" and "360000.00" are one value.
 */
function fieldState(value: string, code?: OptimalCashBalanceFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  return [valid, `${hundredths(value)}`] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, form: OptimalCashBalanceInput): string {
  const issues = optimalCashBalanceFieldIssues(form);
  const codes = new Map(issues.map(({ path, code }) => [path[0], code]));
  const states = optimalCashBalanceFields.map((field) => fieldState(form[field], codes.get(field)));
  return `${company} ${JSON.stringify(states)}`;
}

/** The core's result, claim included, and each field's problem; an empty field is not marked. */
function issuesByField(form: OptimalCashBalanceInput) {
  const calculated = calculateOptimalCashBalance(form);
  const issues = new Map<OptimalCashBalanceField, OptimalCashBalanceFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues) {
    if (code !== "required") issues.set(path[0], code);
  }
  return { calculated, issues };
}

/** The form, its result (undefined while a field is empty or wrong) and its field problems. */
export function useOptimalCashBalance() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-26` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? ma26Form : emptyForm));
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { calculated, issues } = issuesByField(form);
  return {
    form,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    set: (field: OptimalCashBalanceField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma26Form),
  };
}

export type OptimalCashBalanceState = ReturnType<typeof useOptimalCashBalance>;
