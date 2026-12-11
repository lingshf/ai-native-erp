import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateTransferPricing,
  exactTransferPricing,
  type TransferPricingField,
  type TransferPricingFieldCode,
  type TransferPricingInputs,
  type TransferPricingMethod,
  transferPricingClaims,
} from "@erp/core/contracts/transfer-pricing";

/** Teaching sample MA-14 (FAMA-27), the same numbers as `@erp/core/textbook` `ma14TransferPricing.inputs`. */
export const ma14Inputs: TransferPricingInputs = {
  quantity: "10000",
  idleCapacity: "6000",
  marketPrice: "50.00",
  variableCost: "30.00",
  fixedCostPerUnit: "12.00",
  markupRate: "25.00",
  buyerOutsidePrice: "50.00",
};
const blankInputs: TransferPricingInputs = {
  quantity: "",
  idleCapacity: "",
  marketPrice: "",
  variableCost: "",
  fixedCostPerUnit: "",
  markupRate: "",
  buyerOutsidePrice: "",
};

/** How a method's exact price stands against the lowest and the highest acceptable price. */
export type Versus = { readonly minimum: -1 | 0 | 1; readonly maximum: -1 | 0 | 1 };
export type Comparisons = Readonly<Partial<Record<TransferPricingMethod, Versus>>>;

/** The comparisons the wording turns on, read from the exact layer, never the shown figures. */
function comparisonsOf(inputs: TransferPricingInputs): Comparisons {
  const exact = exactTransferPricing(inputs);
  const versus = (method: { versusMinimum: -1 | 0 | 1; versusMaximum: -1 | 0 | 1 }) => ({
    minimum: method.versusMinimum,
    maximum: method.versusMaximum,
  });
  return {
    market: versus(exact.market),
    costPlus: versus(exact.costPlus),
    ...(exact.negotiated && { negotiated: versus(exact.negotiated) }),
  };
}

/**
 * FAMA-27 (D1017): seven fixed fields, calculated in the browser as they are typed with the same
 * core function the `transferPricing` interpret scope runs on the server. An empty field is not
 * yet an error; it only keeps the results hidden.
 */
export function useTransferPricing() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-14` is the first state; the effect
  // below only takes `sample` out of the address.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "MA-14" ? ma14Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-14") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const calculated = calculateTransferPricing(inputs);
  const valid = calculated.status !== "invalid";
  const issues = new Map<TransferPricingField, TransferPricingFieldCode>();
  if (!valid)
    for (const { field, code } of calculated.issues)
      if (inputs[field] !== "") issues.set(field, code);
  return {
    inputs,
    setField: (field: TransferPricingField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    loadSample: () => setInputs(ma14Inputs),
    issues,
    result: valid ? calculated : undefined,
    comparisons: valid ? comparisonsOf(inputs) : {},
    /** Decided once per input for the range and every row and note (D1144). */
    claims: valid ? transferPricingClaims(calculated) : undefined,
  };
}

export type TransferPricingState = ReturnType<typeof useTransferPricing>;
