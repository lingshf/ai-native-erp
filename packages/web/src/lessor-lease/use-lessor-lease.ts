import type { LessorLeaseField } from "@erp/core/contracts/lessor-lease";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa38Form, issuesByField } from "./lessor-lease-form.ts";

const SAMPLE = "FA-38";

/**
 * FAMA-75 (D1309): FA-38's form, calculated in the browser as it is typed with the same core
 * function the `lessorLease` scope runs on the server — once per render, here, the result's owner
 * (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the figures,
 * undefined while a field is empty or wrong or the whole-set rule is broken; `rules` is the
 * broken rule's codes.
 */
export function useLessorLease() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-38` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa38Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: LessorLeaseField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa38Form),
  };
}

export type LessorLeaseState = ReturnType<typeof useLessorLease>;
