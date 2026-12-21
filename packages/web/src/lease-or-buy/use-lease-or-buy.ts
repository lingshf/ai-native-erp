import type { LeaseOrBuyField } from "@erp/core/contracts/lease-or-buy";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma34Form } from "./lease-or-buy-form.ts";

const SAMPLE = "MA-34";

/**
 * FAMA-77 (D1311): MA-34's form, calculated in the browser as it is typed with the same core
 * function the `leaseOrBuy` scope runs on the server — once per render, here, the result's owner
 * (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the figures,
 * undefined while a field is empty or wrong or the whole-set rule is broken; `rules` is the
 * broken rule's codes.
 */
export function useLeaseOrBuy() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-34` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma34Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: LeaseOrBuyField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma34Form),
  };
}

export type LeaseOrBuyState = ReturnType<typeof useLeaseOrBuy>;
