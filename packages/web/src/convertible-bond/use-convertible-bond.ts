import type { ConvertibleBondField } from "@erp/core/contracts/convertible-bond";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma39Form } from "./convertible-bond-form.ts";

const SAMPLE = "MA-39";

/**
 * FAMA-85 (D1327): MA-39's form, calculated in the browser as it is typed with the same core
 * function the `convertibleBond` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong or a whole-set rule is broken; `rules` is
 * the broken rule's code.
 */
export function useConvertibleBond() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-39` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma39Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: ConvertibleBondField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma39Form),
  };
}

export type ConvertibleBondState = ReturnType<typeof useConvertibleBond>;
