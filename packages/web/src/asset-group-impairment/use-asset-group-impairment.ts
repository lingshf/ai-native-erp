import type {
  AssetGroupImpairmentAssetField,
  AssetGroupImpairmentField,
  AssetGroupImpairmentForm,
} from "@erp/core/contracts/asset-group-impairment";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  businessKey,
  emptyForm,
  fa28Form,
  issuesByField,
  withAsset,
  withField,
} from "./asset-group-impairment-form.ts";

export { businessKey };

const SAMPLE = "FA-28";

/**
 * FAMA-55 (D1192): FA-28's form, calculated in the browser as it is typed with the same core
 * function the `assetGroupImpairment` scope runs on the server — once per render, here, the
 * result's owner (S62 rule 30). `result` is undefined while a field is empty or wrong; `issues`
 * names the fields' problems. Typing k adds or drops asset rows (`withField`).
 */
export function useAssetGroupImpairment() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-28` is the first state.
  const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? fa28Form : emptyForm));
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { calculated, issues } = issuesByField(form);
  return {
    form,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    set: (field: AssetGroupImpairmentField, value: string) =>
      setForm((current: AssetGroupImpairmentForm) => withField(current, field, value.trim())),
    setAsset: (at: number, field: AssetGroupImpairmentAssetField, value: string) =>
      setForm((current: AssetGroupImpairmentForm) => withAsset(current, at, field, value.trim())),
    loadSample: () => setForm(fa28Form),
  };
}

export type AssetGroupImpairmentState = ReturnType<typeof useAssetGroupImpairment>;
