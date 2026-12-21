import type { OptionValuationField } from "@erp/core/contracts/option-valuation";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma35Form } from "./option-valuation-form.ts";

const SAMPLE = "MA-35";

/**
 * FAMA-78 (D1312): MA-35's form, calculated in the browser as it is typed with the same core
 * function the `optionValuation` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong or the whole-set rule is broken; `rules` is
 * the broken rule's codes.
 */
export function useOptionValuation() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-35` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma35Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: OptionValuationField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma35Form),
  };
}

export type OptionValuationState = ReturnType<typeof useOptionValuation>;
