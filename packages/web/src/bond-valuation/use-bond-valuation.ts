import type { BondValuationField } from "@erp/core/contracts/bond-valuation";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, issuesByField, ma30Form } from "./bond-valuation-form.ts";

const SAMPLE = "MA-30";

/**
 * FAMA-71 (D1285): MA-30's form, calculated in the browser as it is typed with the same core
 * function the `bondValuation` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong; there is no whole-set rule.
 */
export function useBondValuation() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-30` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? ma30Form : emptyForm));
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    set: (field: BondValuationField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma30Form),
  };
}

export type BondValuationState = ReturnType<typeof useBondValuation>;
