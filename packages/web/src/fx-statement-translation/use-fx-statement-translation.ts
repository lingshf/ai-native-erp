import type { FxStatementTranslationField } from "@erp/core/contracts/fx-statement-translation";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { emptyForm, fa32Form, issuesByField } from "./fx-statement-translation-form.ts";

const SAMPLE = "FA-32";

/**
 * FAMA-63 (D1251): FA-32's form, calculated in the browser as it is typed with the same core
 * function the `fxStatementTranslation` scope runs on the server — once per render, here, the
 * result's owner (S63 rule 30). The form holds the trimmed text and is what ✦ sends. `result` is
 * the figures, undefined while a field is empty or wrong.
 */
export function useFxStatementTranslation() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-32` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa32Form : emptyForm));
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { calculated, codes, issues } = issuesByField(form);
  return {
    form,
    codes,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    set: (field: FxStatementTranslationField, value: string) =>
      setForm((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setForm(fa32Form),
  };
}

export type FxStatementTranslationState = ReturnType<typeof useFxStatementTranslation>;
