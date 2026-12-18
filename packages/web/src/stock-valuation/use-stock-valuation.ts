import type { StockValuationField } from "@erp/core/contracts/stock-valuation";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, issuesByField, ma31Form } from "./stock-valuation-form.ts";

const SAMPLE = "MA-31";

/**
 * FAMA-72 (D1290): MA-31's form, calculated in the browser as it is typed with the same core
 * function the `stockValuation` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong or the whole-set rule is broken; `rules` is
 * the broken rule's codes.
 */
export function useStockValuation() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-31` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? ma31Form : emptyForm));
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
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: StockValuationField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma31Form),
  };
}

export type StockValuationState = ReturnType<typeof useStockValuation>;
