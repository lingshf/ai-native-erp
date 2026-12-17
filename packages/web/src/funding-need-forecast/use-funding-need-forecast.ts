import type { FundingNeedForecastField } from "@erp/core/contracts/funding-need-forecast";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, issuesByField, ma29Form } from "./funding-need-forecast-form.ts";

const SAMPLE = "MA-29";

/**
 * FAMA-70 (D1278): MA-29's form, calculated in the browser as it is typed with the same core
 * function the `fundingNeedForecast` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or the whole-set rule is broken;
 * `rules` lists the broken rule.
 */
export function useFundingNeedForecast() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-29` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? ma29Form : emptyForm));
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
    set: (field: FundingNeedForecastField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma29Form),
  };
}

export type FundingNeedForecastState = ReturnType<typeof useFundingNeedForecast>;
