import type { EquityMethodTransitionField } from "@erp/core/contracts/equity-method-transition";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa42Form, issuesByField } from "./equity-method-transition-form.ts";

const SAMPLE = "FA-42";

/**
 * FAMA-86 (D1331): FA-42's form, calculated in the browser as it is typed with the same core
 * function the `equityMethodTransition` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed values and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or a whole-set rule is broken;
 * `rules` is the broken rule's codes.
 */
export function useEquityMethodTransition() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-42` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa42Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: EquityMethodTransitionField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa42Form),
  };
}

export type EquityMethodTransitionState = ReturnType<typeof useEquityMethodTransition>;
