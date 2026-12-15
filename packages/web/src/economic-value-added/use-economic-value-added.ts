import type {
  EconomicValueAddedField,
  EconomicValueAddedInput,
} from "@erp/core/contracts/economic-value-added";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { businessKey, emptyForm, issuesByField, ma24Form } from "./economic-value-added-form.ts";

export { businessKey };

const SAMPLE = "MA-24";

/**
 * FAMA-57 (D1213): MA-24's form, calculated in the browser as it is typed with the same core
 * function the `economicValueAdded` scope runs on the server — once per render, here, the
 * result's owner (S62 rule 30). The form holds the trimmed text, which is what ✦ sends. `result`
 * is undefined while a field is empty or wrong; `issues` names the fields' problems.
 */
export function useEconomicValueAdded() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-24` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? ma24Form : emptyForm));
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
    set: (field: EconomicValueAddedField, value: string) =>
      setForm((current: EconomicValueAddedInput) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma24Form),
  };
}

export type EconomicValueAddedState = ReturnType<typeof useEconomicValueAdded>;
