import type { WorkingCapitalFinancingField } from "@erp/core/contracts/working-capital-financing";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma42Form } from "./working-capital-financing-form.ts";

const SAMPLE = "MA-42";

/**
 * FAMA-91 (D1341): MA-42's form, calculated in the browser as it is typed with the same core
 * function the `workingCapitalFinancing` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or a whole-set rule is broken;
 * `rules` is the broken rule's code.
 */
export function useWorkingCapitalFinancing() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-42` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma42Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: WorkingCapitalFinancingField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma42Form),
  };
}

export type WorkingCapitalFinancingState = ReturnType<typeof useWorkingCapitalFinancing>;
