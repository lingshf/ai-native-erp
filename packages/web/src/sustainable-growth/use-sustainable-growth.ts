import type { SustainableGrowthField } from "@erp/core/contracts/sustainable-growth";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma36Form } from "./sustainable-growth-form.ts";

const SAMPLE = "MA-36";

/**
 * FAMA-80 (D1316): MA-36's form, calculated in the browser as it is typed with the same core
 * function the `sustainableGrowth` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong or the whole-set rule is broken; `rules` is
 * the broken rule's codes.
 */
export function useSustainableGrowth() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-36` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma36Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: SustainableGrowthField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma36Form),
  };
}

export type SustainableGrowthState = ReturnType<typeof useSustainableGrowth>;
