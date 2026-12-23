import type {
  VariableConsiderationMethod,
  VariableConsiderationNumberField,
} from "@erp/core/contracts/variable-consideration";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa44Form, issuesByField } from "./variable-consideration-form.ts";

const SAMPLE = "FA-44";

/**
 * FAMA-90 (D1340): FA-44's form, calculated in the browser as it is typed with the same core
 * function the `variableConsideration` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed values and the method and is what ✦
 * sends. `result` is the figures, undefined while a field is empty or wrong or a whole-set rule
 * is broken; `rules` is the broken rule's codes.
 */
export function useVariableConsideration() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-44` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa44Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: VariableConsiderationNumberField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    setMethod: (method: VariableConsiderationMethod) =>
      setForm((current) => ({ ...current, method })),
    loadSample: () => setForm(fa44Form),
  };
}

export type VariableConsiderationState = ReturnType<typeof useVariableConsideration>;
