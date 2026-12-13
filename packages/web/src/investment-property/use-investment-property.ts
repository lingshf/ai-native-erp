import type {
  InvestmentPropertyField,
  InvestmentPropertyForm,
} from "@erp/core/contracts/investment-property";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  businessKey,
  emptyForm,
  fa27Form,
  issuesByField,
  withYears,
} from "./investment-property-form.ts";

export { businessKey };

const SAMPLE = "FA-27";

/**
 * FAMA-54 (D1183): FA-27's form, calculated in the browser as it is typed with the same core
 * function the `investmentProperty` scope runs on the server — once per render, here, the
 * result's owner (S62 rule 30). `result` is undefined while a field is empty or wrong; `issues`
 * names the fields' problems. Typing m adds or drops fair value cells (`withYears`).
 */
export function useInvestmentProperty() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-27` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa27Form : emptyForm));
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
    set: (field: InvestmentPropertyField, value: string) =>
      setForm((current: InvestmentPropertyForm) =>
        field === "years"
          ? withYears(current, value.trim())
          : { ...current, [field]: value.trim() },
      ),
    setFairValue: (at: number, value: string) =>
      setForm((current: InvestmentPropertyForm) => ({
        ...current,
        fairValues: current.fairValues.map((cell, index) => (index === at ? value.trim() : cell)),
      })),
    loadSample: () => setForm(fa27Form),
  };
}

export type InvestmentPropertyState = ReturnType<typeof useInvestmentProperty>;
