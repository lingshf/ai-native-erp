import type { SafetyStockField } from "@erp/core/contracts/safety-stock";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma43Form } from "./safety-stock-form.ts";

const SAMPLE = "MA-43";

/**
 * FAMA-93 (D1348): MA-43's form, calculated in the browser as it is typed with the same core
 * function the `safetyStock` scope runs on the server — once per render, here, the result's owner
 * (S63 rule 30). The form holds the trimmed values and is what ✦ sends. `result` is the figures,
 * undefined while a field is empty or wrong or a whole-set rule is broken; `rules` is the broken
 * rule's code.
 */
export function useSafetyStock() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-43` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma43Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: SafetyStockField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma43Form),
  };
}

export type SafetyStockState = ReturnType<typeof useSafetyStock>;
