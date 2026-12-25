import type {
  SignificantFinancingNumberField,
  SignificantFinancingTiming,
} from "@erp/core/contracts/significant-financing";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa48Form, issuesByField } from "./significant-financing-form.ts";

const SAMPLE = "FA-48";

/**
 * FAMA-98 (D1364): FA-48's form, calculated in the browser as it is typed with the same core
 * function the `significantFinancing` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the choice and the trimmed values and is what ✦
 * sends. `result` is the figures, undefined while a field is empty or wrong. There is no
 * whole-set rule, so `rules` is always undefined.
 */
export function useSignificantFinancing() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-48` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa48Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: undefined,
    set: (field: SignificantFinancingNumberField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    setTiming: (timing: SignificantFinancingTiming) =>
      setForm((current) => ({ ...current, timing })),
    loadSample: () => setForm(fa48Form),
  };
}

export type SignificantFinancingState = ReturnType<typeof useSignificantFinancing>;
