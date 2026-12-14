import type { CostOfCapitalField, CostOfCapitalInput } from "@erp/core/contracts/cost-of-capital";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { businessKey, emptyForm, issuesByField, ma23Form } from "./cost-of-capital-form.ts";

export { businessKey };

const SAMPLE = "MA-23";

/**
 * FAMA-56 (D1195): MA-23's form, calculated in the browser as it is typed with the same core
 * function the `costOfCapital` scope runs on the server — once per render, here, the result's
 * owner (S62 rule 30). `result` is undefined while a field is empty or wrong; `issues` names the
 * fields' problems.
 */
export function useCostOfCapital() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-23` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? ma23Form : emptyForm));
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
    set: (field: CostOfCapitalField, value: string) =>
      setForm((current: CostOfCapitalInput) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma23Form),
  };
}

export type CostOfCapitalState = ReturnType<typeof useCostOfCapital>;
