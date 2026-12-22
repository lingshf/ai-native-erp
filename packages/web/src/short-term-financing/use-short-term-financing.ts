import type { ShortTermFinancingField } from "@erp/core/contracts/short-term-financing";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma37Form } from "./short-term-financing-form.ts";

const SAMPLE = "MA-37";

/**
 * FAMA-81 (D1319): MA-37's form, calculated in the browser as it is typed with the same core
 * function the `shortTermFinancing` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or the whole-set rule is broken;
 * `rules` is the broken rule's codes.
 */
export function useShortTermFinancing() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-37` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma37Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: ShortTermFinancingField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma37Form),
  };
}

export type ShortTermFinancingState = ReturnType<typeof useShortTermFinancing>;
