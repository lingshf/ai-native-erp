import type { DefinedBenefitPlanField } from "@erp/core/contracts/defined-benefit-plan";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa41Form, issuesByField } from "./defined-benefit-plan-form.ts";

const SAMPLE = "FA-41";

/**
 * FAMA-84 (D1326): FA-41's form, calculated in the browser as it is typed with the same core
 * function the `definedBenefitPlan` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed amounts and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or a whole-set rule is broken;
 * `rules` is the broken rule's codes.
 */
export function useDefinedBenefitPlan() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-41` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa41Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: DefinedBenefitPlanField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa41Form),
  };
}

export type DefinedBenefitPlanState = ReturnType<typeof useDefinedBenefitPlan>;
