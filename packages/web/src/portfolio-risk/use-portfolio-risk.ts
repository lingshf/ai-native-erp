import type { PortfolioRiskField } from "@erp/core/contracts/portfolio-risk";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma38Form } from "./portfolio-risk-form.ts";

const SAMPLE = "MA-38";

/**
 * FAMA-83 (D1322): MA-38's form, calculated in the browser as it is typed with the same core
 * function the `portfolioRisk` scope runs on the server — once per render, here, the result's
 * owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result` is the
 * figures, undefined while a field is empty or wrong; there is no whole-set rule.
 */
export function usePortfolioRisk() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-38` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma38Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "fieldIssues" ? undefined : calculated,
    set: (field: PortfolioRiskField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma38Form),
  };
}

export type PortfolioRiskState = ReturnType<typeof usePortfolioRisk>;
