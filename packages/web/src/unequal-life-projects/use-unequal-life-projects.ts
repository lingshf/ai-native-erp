import type { UnequalLifeProjectsField } from "@erp/core/contracts/unequal-life-projects";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma45Form } from "./unequal-life-projects-form.ts";

const SAMPLE = "MA-45";

/**
 * FAMA-97 (D1362): MA-45's form, calculated in the browser as it is typed with the same core
 * function the `unequalLifeProjects` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed values and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or the whole-set rule is broken;
 * `rules` is the broken rule's code.
 */
export function useUnequalLifeProjects() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-45` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma45Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: UnequalLifeProjectsField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma45Form),
  };
}

export type UnequalLifeProjectsState = ReturnType<typeof useUnequalLifeProjects>;
