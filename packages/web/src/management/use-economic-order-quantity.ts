import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateEconomicOrderQuantity,
  type EconomicOrderQuantityField,
  type EconomicOrderQuantityFieldCode,
  type EconomicOrderQuantityInput,
  economicOrderQuantityBasis,
  economicOrderQuantityFieldIssues,
} from "@erp/core/contracts/economic-order-quantity";
import { economicOrderQuantityClaims } from "@erp/core/contracts/economic-order-quantity-claims";

/** The form: every field as typed, the custom quantity blank when there is none. */
export type EconomicOrderQuantityForm = Required<EconomicOrderQuantityInput>;

/** Teaching sample MA-20 (FAMA-49), the same numbers as `@erp/core/textbook` `ma20Inputs`. */
const ma20Form: EconomicOrderQuantityForm = {
  demand: "3600",
  orderCost: "200.00",
  holdingCost: "4.00",
  workingDays: "360",
  leadDays: "5",
  safetyStock: "30",
  customQuantity: "400",
};

const blankForm: EconomicOrderQuantityForm = {
  demand: "",
  orderCost: "",
  holdingCost: "",
  workingDays: "",
  leadDays: "",
  safetyStock: "",
  customQuantity: "",
};

/** The input as sent (D1142 ④): no `customQuantity` key while it is blank. */
export function wireInput({ customQuantity, ...rest }: EconomicOrderQuantityForm) {
  return customQuantity === "" ? rest : { ...rest, customQuantity };
}

const bigintAsText = (_key: string, value: unknown) =>
  typeof value === "bigint" ? `${value}` : value;

/**
 * The business key (D1142 ⑤): the company and the input as whole numbers and cents, a blank
 * custom quantity as none, so "200" and "200.00" are one key. Input with field issues keys as typed.
 */
export function businessKey(company: string, input: EconomicOrderQuantityInput): string {
  const wellFormed = economicOrderQuantityFieldIssues(input).length === 0;
  const keyed = wellFormed ? economicOrderQuantityBasis(input) : input;
  return `${company} ${JSON.stringify(keyed, bigintAsText)}`;
}

/** The result, its claims, and each filled field's problem by field. */
function calculated(input: EconomicOrderQuantityForm) {
  const { result, facts } = calculateEconomicOrderQuantity(input);
  const issues = new Map<EconomicOrderQuantityField, EconomicOrderQuantityFieldCode>();
  if (!facts) {
    for (const { path, code } of result.issues) if (code !== "required") issues.set(path[0], code);
    return { issues, result: undefined, claims: undefined };
  }
  return { issues, result, claims: economicOrderQuantityClaims(facts) };
}

/**
 * FAMA-49 (D1142): MA-20's form, calculated in the browser as it is typed with the same core
 * function the `economicOrderQuantity` scope runs on the server; the page's notes come from the
 * one claim gate (S61 rule 27). `result` is undefined while a field is empty or wrong; `issues`
 * names only the filled fields that are wrong.
 */
export function useEconomicOrderQuantity() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-20` is the first state.
  const [input, setInput] = useState<EconomicOrderQuantityForm>(() =>
    params.get("sample") === "MA-20" ? ma20Form : blankForm,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-20") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  return {
    input,
    ...calculated(input),
    setField: (field: EconomicOrderQuantityField, value: string) =>
      setInput((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInput(ma20Form),
  };
}

export type EconomicOrderQuantityState = ReturnType<typeof useEconomicOrderQuantity>;
