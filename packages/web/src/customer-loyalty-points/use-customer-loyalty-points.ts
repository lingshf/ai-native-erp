import type { CustomerLoyaltyPointsField } from "@erp/core/contracts/customer-loyalty-points";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa45Form, issuesByField } from "./customer-loyalty-points-form.ts";

const SAMPLE = "FA-45";

/**
 * FAMA-92 (D1347): FA-45's form, calculated in the browser as it is typed with the same core
 * function the `customerLoyaltyPoints` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed values and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or a whole-set rule is broken;
 * `rules` is the broken rule's codes.
 */
export function useCustomerLoyaltyPoints() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-45` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa45Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: CustomerLoyaltyPointsField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa45Form),
  };
}

export type CustomerLoyaltyPointsState = ReturnType<typeof useCustomerLoyaltyPoints>;
