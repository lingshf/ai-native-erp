import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateIntangibleAsset,
  type IntangibleAssetField,
  type IntangibleAssetFieldCode,
  type IntangibleAssetInput,
  intangibleAssetBasis,
} from "@erp/core/contracts/intangible-asset";

/** The form as the page holds it: the core's fields, the test's tick and a page-only name. */
export interface IntangibleForm {
  readonly name: string;
  readonly research: string;
  readonly developmentExpensed: string;
  readonly developmentCapitalised: string;
  readonly lifeYears: string;
  readonly startMonth: string;
  readonly tested: boolean;
  readonly testYear: string;
  readonly recoverable: string;
}
export type IntangibleTextField = Exclude<keyof IntangibleForm, "tested">;

const blank: IntangibleForm = {
  name: "",
  research: "",
  developmentExpensed: "",
  developmentCapitalised: "",
  lifeYears: "",
  startMonth: "",
  tested: false,
  testYear: "",
  recoverable: "",
};

/** Teaching sample FA-22 (FAMA-43), the same numbers as `@erp/core/textbook` `fa22Inputs`. */
const fa22 = (name: string): IntangibleForm => ({
  name,
  research: "300000.00",
  developmentExpensed: "200000.00",
  developmentCapitalised: "1200000.00",
  lifeYears: "10",
  startMonth: "4",
  tested: true,
  testYear: "3",
  recoverable: "800000.00",
});

/**
 * The form without its name: exactly what the core and the ✦ request receive (D1129 ④). An
 * unticked test is `null`, so a year or amount typed before ticking is neither checked nor sent.
 */
export const coreInput = (form: IntangibleForm): IntangibleAssetInput => ({
  research: form.research,
  developmentExpensed: form.developmentExpensed,
  developmentCapitalised: form.developmentCapitalised,
  lifeYears: form.lifeYears,
  startMonth: form.startMonth,
  impairment: form.tested ? { year: form.testYear, recoverable: form.recoverable } : null,
});

const bigintAsText = (_key: string, value: unknown) =>
  typeof value === "bigint" ? `${value}` : value;

/**
 * The business key (S59 rule 11): the company and the input in cents and whole numbers, in a
 * fixed order and without the name, so "4" and "04" are one key. Input with field issues keys
 * as typed.
 */
export function businessKey(company: string, input: IntangibleAssetInput): string {
  const basis =
    calculateIntangibleAsset(input).status === "fieldIssues" ? input : intangibleAssetBasis(input);
  return `${company} ${JSON.stringify(basis, bigintAsText)}`;
}

/** Each filled field's problem; an empty one is not shown. */
function issuesByField(input: IntangibleAssetInput) {
  const calculated = calculateIntangibleAsset(input);
  const issues = new Map<IntangibleAssetField, IntangibleAssetFieldCode>();
  if (calculated.status === "ok") return { calculated, issues };
  for (const { field, code } of calculated.issues) if (code !== "required") issues.set(field, code);
  return { calculated, issues };
}

/**
 * FAMA-43 (D1129): FA-22's form, calculated in the browser as it is typed with the same core
 * function the `intangibleAsset` scope runs on the server. `result` is undefined while a field is
 * empty or wrong; `issues` names only the filled fields that are wrong.
 */
export function useIntangibleAssets(sampleName: string) {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-22` is the first state.
  const [form, setForm] = useState<IntangibleForm>(() =>
    params.get("sample") === "FA-22" ? fa22(sampleName) : blank,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-22") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const input = coreInput(form);
  const { calculated, issues } = issuesByField(input);
  return {
    form,
    input,
    issues,
    result: calculated.status === "ok" ? calculated : undefined,
    setField: (field: IntangibleTextField, value: string) =>
      setForm((current) => ({ ...current, [field]: field === "name" ? value : value.trim() })),
    setTested: (tested: boolean) => setForm((current) => ({ ...current, tested })),
    loadSample: () => setForm(fa22(sampleName)),
  };
}

export type IntangibleAssetsState = ReturnType<typeof useIntangibleAssets>;
