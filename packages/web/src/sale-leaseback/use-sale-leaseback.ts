import type {
  SaleLeasebackNumberField,
  SaleLeasebackTransfer,
} from "@erp/core/contracts/sale-leaseback";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, fa43Form, issuesByField } from "./sale-leaseback-form.ts";

const SAMPLE = "FA-43";

/**
 * FAMA-88 (D1336): FA-43's form, calculated in the browser as it is typed with the same core
 * function the `saleLeaseback` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the choice and the trimmed values and is what ✦ sends.
 * `result` is the figures, undefined while a field is empty or wrong or a whole-set rule is
 * broken; `rules` is the broken rule's codes.
 */
export function useSaleLeaseback() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-43` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, fa43Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: SaleLeasebackNumberField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    setTransfer: (transfer: SaleLeasebackTransfer) =>
      setForm((current) => ({ ...current, transfer })),
    loadSample: () => setForm(fa43Form),
  };
}

export type SaleLeasebackState = ReturnType<typeof useSaleLeaseback>;
