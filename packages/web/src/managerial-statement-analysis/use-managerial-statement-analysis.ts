import type { ManagerialStatementAnalysisField } from "@erp/core/contracts/managerial-statement-analysis";
import { useSampleDeepLink } from "../management/calculator-page.ts";
import { emptyForm, issuesByField, ma41Form } from "./managerial-statement-analysis-form.ts";

const SAMPLE = "MA-41";

/**
 * FAMA-89 (D1337): MA-41's form, calculated in the browser as it is typed with the same core
 * function the `managerialStatementAnalysis` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed numbers and is what ✦ sends. `result`
 * is the figures, undefined while a field is empty or wrong or a whole-set rule is broken;
 * `rules` is the broken rule's code.
 */
export function useManagerialStatementAnalysis() {
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-41` is the first state.
  const [form, setForm] = useSampleDeepLink(SAMPLE, ma41Form, emptyForm);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    rules: calculated.status === "invalid" ? calculated.issues.map(({ code }) => code) : undefined,
    set: (field: ManagerialStatementAnalysisField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(ma41Form),
  };
}

export type ManagerialStatementAnalysisState = ReturnType<typeof useManagerialStatementAnalysis>;
