import type {
  NonmonetaryExchangeBasisChoice,
  NonmonetaryExchangeBootDirection,
  NonmonetaryExchangeField,
} from "@erp/core/contracts/nonmonetary-exchange";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, fa31Form, inputOf, issuesByField } from "./nonmonetary-exchange-form.ts";

const SAMPLE = "FA-31";

/**
 * FAMA-62 (D1240): FA-31's form, calculated in the browser as it is typed with the same core
 * function the `nonmonetaryExchange` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed text; `input` is what ✦ sends.
 * `result` is the figures; `rules` the whole-set rules broken; both undefined while a shown field
 * is empty or wrong.
 */
export function useNonmonetaryExchange() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-31` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa31Form : emptyForm));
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
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: NonmonetaryExchangeField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    setBasis: (fairValueBasis: NonmonetaryExchangeBasisChoice) =>
      setForm((current) => ({ ...current, fairValueBasis })),
    setDirection: (bootDirection: NonmonetaryExchangeBootDirection) =>
      setForm((current) => ({ ...current, bootDirection })),
    loadSample: () => setForm(fa31Form),
  };
}

export type NonmonetaryExchangeState = ReturnType<typeof useNonmonetaryExchange>;
