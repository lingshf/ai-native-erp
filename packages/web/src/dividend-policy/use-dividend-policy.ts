import type { DividendPolicyField } from "@erp/core/contracts/dividend-policy";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, issuesByField, ma28Form } from "./dividend-policy-form.ts";

const SAMPLE = "MA-28";

/**
 * FAMA-68 (D1265): MA-28's form, calculated in the browser as it is typed with the same core
 * function the `dividendPolicy` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong; there is no whole-set rule.
 */
export function useDividendPolicy() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-28` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? ma28Form : emptyForm));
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
    set: (field: DividendPolicyField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma28Form),
  };
}

export type DividendPolicyState = ReturnType<typeof useDividendPolicy>;
