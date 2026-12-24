import type { SalesWithRightOfReturnField } from "@erp/core/contracts/sales-with-right-of-return";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa46Form, issuesByField } from "./sales-with-right-of-return-form.ts";

const SAMPLE = "FA-46";

/**
 * FAMA-94 (D1352): FA-46's form, calculated in the browser as it is typed with the same core
 * function the `salesWithRightOfReturn` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed values and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or the whole-set rule is broken;
 * `rules` is the broken rule's codes.
 */
export function useSalesWithRightOfReturn() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-46` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa46Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: SalesWithRightOfReturnField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa46Form),
  };
}

export type SalesWithRightOfReturnState = ReturnType<typeof useSalesWithRightOfReturn>;
