import type { GradualSupplyField } from "@erp/core/contracts/gradual-supply";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma44Form } from "./gradual-supply-form.ts";

const SAMPLE = "MA-44";

/**
 * FAMA-95 (D1353): MA-44's form, calculated in the browser as it is typed with the same core
 * function the `gradualSupply` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed values and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong or the whole-set rule is broken; `rules` is
 * the broken rule's code.
 */
export function useGradualSupply() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-44` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma44Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: GradualSupplyField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma44Form),
  };
}

export type GradualSupplyState = ReturnType<typeof useGradualSupply>;
