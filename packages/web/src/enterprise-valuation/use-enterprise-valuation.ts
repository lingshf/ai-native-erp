import type { EnterpriseValuationField } from "@erp/core/contracts/enterprise-valuation";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma32Form } from "./enterprise-valuation-form.ts";

const SAMPLE = "MA-32";

/**
 * FAMA-73 (D1299): MA-32's form, calculated in the browser as it is typed with the same core
 * function the `enterpriseValuation` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or the whole-set rule is broken;
 * `rules` is the broken rule's codes.
 */
export function useEnterpriseValuation() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-32` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma32Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: EnterpriseValuationField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma32Form),
  };
}

export type EnterpriseValuationState = ReturnType<typeof useEnterpriseValuation>;
