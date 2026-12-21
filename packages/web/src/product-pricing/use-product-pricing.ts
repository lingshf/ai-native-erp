import type { ProductPricingField } from "@erp/core/contracts/product-pricing";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma33Form } from "./product-pricing-form.ts";

const SAMPLE = "MA-33";

/**
 * FAMA-76 (D1310): MA-33's form, calculated in the browser as it is typed with the same core
 * function the `productPricing` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong; there is no whole-set rule.
 */
export function useProductPricing() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-33` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma33Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    set: (field: ProductPricingField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma33Form),
  };
}

export type ProductPricingState = ReturnType<typeof useProductPricing>;
