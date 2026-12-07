import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateProductMix,
  type ProductMixField,
  type ProductMixInputs,
  type ProductMixIssueCode,
  type ProductMixProduct,
  type ProductMixProductField,
  PRODUCT_MIX_MAX_PRODUCTS,
  productMixFieldIssues,
} from "@erp/core/contracts/product-mix";

const product = (
  label: string,
  unitPrice: string,
  unitVariableCost: string,
  resourcePerUnit: string,
  maxDemand: string,
): ProductMixProduct => ({ label, unitPrice, unitVariableCost, resourcePerUnit, maxDemand });

/** Teaching sample MA-12 (FAMA-24), the same numbers as `@erp/core/textbook` `ma12ProductMix.inputs`. */
export const ma12Inputs: ProductMixInputs = {
  products: [
    product("A 台灯", "120.00", "70.00", "2.50", "300"),
    product("B 风扇", "200.00", "120.00", "5.00", "150"),
    product("C 插线板", "45.00", "25.00", "0.80", "500"),
  ],
  capacity: "1000.00",
  fixedCosts: "12000.00",
};
const blankProduct = product("", "", "", "", "");
const blankInputs: ProductMixInputs = { products: [blankProduct], capacity: "", fixedCosts: "" };

/** Where an issue is shown: a whole-set field, or `${row}-${field}` for a product's field. */
export type ProductMixSpot = "capacity" | "fixedCosts" | `${number}-${ProductMixProductField}`;
export const productSpot = (row: number, field: ProductMixProductField): ProductMixSpot =>
  `${row}-${field}`;

function issuesBySpot(inputs: ProductMixInputs): Map<ProductMixSpot, ProductMixIssueCode> {
  const value = (row: number | undefined, field: ProductMixField) =>
    row === undefined
      ? inputs[field as "capacity" | "fixedCosts"]
      : inputs.products[row - 1]?.[field as ProductMixProductField];
  // An empty field is not yet an error; the result simply waits for it.
  return new Map(
    productMixFieldIssues(inputs).flatMap(({ row, field, code }) => {
      if (field === undefined || value(row, field) === "") return [];
      const spot =
        row === undefined
          ? (field as "capacity" | "fixedCosts")
          : productSpot(row, field as ProductMixProductField);
      return [[spot, code] as const];
    }),
  );
}

/**
 * FAMA-24 (D992, D993): one product per row (1 to 8) plus the hours available and the fixed costs,
 * calculated in the browser as they are typed with the same core function the `productMix`
 * interpret scope runs on the server. Numbers are kept without surrounding spaces; a name as typed.
 */
export function useProductMix() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-12` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "MA-12" ? ma12Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-12") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const setProducts = (change: (products: readonly ProductMixProduct[]) => ProductMixProduct[]) =>
    setInputs((current) => ({ ...current, products: change(current.products) }));
  const calculated = calculateProductMix(inputs);
  return {
    inputs,
    setWhole: (field: "capacity" | "fixedCosts", value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    setProductField: (index: number, field: ProductMixProductField, value: string) =>
      setProducts((products) =>
        products.map((item, at) =>
          at === index ? { ...item, [field]: field === "label" ? value : value.trim() } : item,
        ),
      ),
    addProduct: () => setProducts((products) => [...products, blankProduct]),
    removeProduct: (index: number) =>
      setProducts((products) => products.filter((_item, at) => at !== index)),
    loadSample: () => setInputs(ma12Inputs),
    canAdd: inputs.products.length < PRODUCT_MIX_MAX_PRODUCTS,
    // The 1..8 count rule: removing every row is the only way to break it on this page.
    noProducts: inputs.products.length === 0,
    issues: issuesBySpot(inputs),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type ProductMixState = ReturnType<typeof useProductMix>;
