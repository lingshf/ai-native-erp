import type { HeldForSaleField } from "@erp/core/contracts/held-for-sale";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, fa33Form, issuesByField } from "./held-for-sale-form.ts";

const SAMPLE = "FA-33";

/**
 * FAMA-64 (D1256): FA-33's form, calculated in the browser as it is typed with the same core
 * function the `heldForSale` scope runs on the server — once per render, here, the result's owner
 * (S63 rule 30). The form holds the trimmed text and is what ✦ sends. `result` is the figures,
 * undefined while a field is empty or wrong or a whole-set rule is broken; `rules` lists the
 * broken rules in their fixed order.
 */
export function useHeldForSale() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-33` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa33Form : emptyForm));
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
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: HeldForSaleField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa33Form),
  };
}

export type HeldForSaleState = ReturnType<typeof useHeldForSale>;
