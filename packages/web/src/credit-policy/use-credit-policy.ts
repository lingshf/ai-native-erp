import type { CreditPolicyPath } from "@erp/core/contracts/credit-policy";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  businessKey,
  emptyForm,
  issuesByField,
  ma25Form,
  withValue,
} from "./credit-policy-form.ts";

export { businessKey };

const SAMPLE = "MA-25";

/**
 * FAMA-60 (D1232): MA-25's form, calculated in the browser as it is typed with the same core
 * function the `creditPolicy` scope runs on the server — once per render, here, the result's
 * owner (S62 rule 30). The form holds the trimmed text, which is what ✦ sends. `result` is
 * undefined while a field is empty or wrong; `issues` names the fields' problems.
 */
export function useCreditPolicy() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-25` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? ma25Form : emptyForm));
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
    set: (path: CreditPolicyPath, value: string) =>
      setForm((current) => withValue(current, path, value.trim())),
    loadSample: () => setForm(ma25Form),
  };
}

export type CreditPolicyState = ReturnType<typeof useCreditPolicy>;
