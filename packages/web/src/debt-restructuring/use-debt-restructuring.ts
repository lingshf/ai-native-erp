import type {
  DebtRestructuringField,
  DebtRestructuringMethod,
} from "@erp/core/contracts/debt-restructuring";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, fa30Form, inputOf, issuesByField } from "./debt-restructuring-form.ts";

const SAMPLE = "FA-30";

/**
 * FAMA-59 (D1225): FA-30's form, calculated in the browser as it is typed with the same core
 * function the `debtRestructuring` scope runs on the server — once per render, here, the result's
 * owner (S62 rule 30). The form holds the trimmed text; `input` is what ✦ sends, the chosen
 * method's fields only. `result` is undefined while a shown field is empty or wrong.
 */
export function useDebtRestructuring() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-30` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa30Form : emptyForm));
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { calculated, issues } = issuesByField(form);
  return {
    form,
    input: inputOf(form),
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    set: (field: DebtRestructuringField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    setMethod: (method: DebtRestructuringMethod) => setForm((current) => ({ ...current, method })),
    loadSample: () => setForm(fa30Form),
  };
}

export type DebtRestructuringState = ReturnType<typeof useDebtRestructuring>;
