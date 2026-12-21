import type { BusinessCombinationField } from "@erp/core/contracts/business-combination";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa39Form, issuesByField } from "./business-combination-form.ts";

const SAMPLE = "FA-39";

/**
 * FAMA-79 (D1315): FA-39's form, calculated in the browser as it is typed with the same core
 * function the `businessCombination` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the chosen type and the trimmed numbers and is
 * what ✦ sends. `result` is the figures, undefined while a field is empty or wrong; there is no
 * whole-set rule.
 */
export function useBusinessCombination() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-39` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa39Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    set: (field: BusinessCombinationField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa39Form),
  };
}

export type BusinessCombinationState = ReturnType<typeof useBusinessCombination>;
