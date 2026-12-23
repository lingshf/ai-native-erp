import type { FairValueMeasurementField } from "@erp/core/contracts/fair-value-measurement";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa40Form, issuesByField } from "./fair-value-measurement-form.ts";

const SAMPLE = "FA-40";

/**
 * FAMA-82 (D1321): FA-40's form, calculated in the browser as it is typed with the same core
 * function the `fairValueMeasurement` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the chosen principal market and the trimmed
 * amounts and is what ✦ sends. `result` is the figures, undefined while a field is empty or wrong
 * or a whole-set rule is broken; `rules` is the broken rule's codes.
 */
export function useFairValueMeasurement() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-40` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa40Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: FairValueMeasurementField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa40Form),
  };
}

export type FairValueMeasurementState = ReturnType<typeof useFairValueMeasurement>;
