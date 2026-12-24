import type { ContractCostsField } from "@erp/core/contracts/contract-costs";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa47Form, issuesByField } from "./contract-costs-form.ts";

const SAMPLE = "FA-47";

/**
 * FAMA-96 (D1361): FA-47's form, calculated in the browser as it is typed with the same core
 * function the `contractCosts` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed values and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong or the whole-set rule is broken; `rules` is
 * the broken rule's codes.
 */
export function useContractCosts() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-47` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa47Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: ContractCostsField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa47Form),
  };
}

export type ContractCostsState = ReturnType<typeof useContractCosts>;
