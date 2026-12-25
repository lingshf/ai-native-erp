import type { CapitalStructureField } from "@erp/core/contracts/capital-structure";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma46Form } from "./capital-structure-form.ts";

const SAMPLE = "MA-46";

/**
 * FAMA-99 (D1365): MA-46's form, calculated in the browser as it is typed with the same core
 * function the `capitalStructure` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed values and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong or a whole-set rule is broken; `rules` is
 * the broken rule's code.
 */
export function useCapitalStructure() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-46` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma46Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: CapitalStructureField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma46Form),
  };
}

export type CapitalStructureState = ReturnType<typeof useCapitalStructure>;
