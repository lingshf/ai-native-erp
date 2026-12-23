import type { ProjectSensitivityField } from "@erp/core/contracts/project-sensitivity";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma40Form } from "./project-sensitivity-form.ts";

const SAMPLE = "MA-40";

/**
 * FAMA-87 (D1332): MA-40's form, calculated in the browser as it is typed with the same core
 * function the `projectSensitivity` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or a whole-set rule is broken;
 * `rules` is the broken rule's code.
 */
export function useProjectSensitivity() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-40` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma40Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: ProjectSensitivityField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma40Form),
  };
}

export type ProjectSensitivityState = ReturnType<typeof useProjectSensitivity>;
