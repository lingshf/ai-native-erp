import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateJointProducts,
  type JointProductField,
  type JointProductsFieldCode,
  type JointProductsInput,
  type JointProductsPath,
  jointProductsBasis,
  MAX_PRODUCTS,
  MIN_PRODUCTS,
} from "@erp/core/contracts/joint-products";

/**
 * A joint product as the page holds it: one text box per number, so the plan's two fields are
 * flat here and become the core's `further` (null when both are empty) only in `coreInput`.
 */
export interface ProductRow {
  readonly id: number;
  readonly name: string;
  readonly quantity: string;
  readonly splitPrice: string;
  readonly furtherCost: string;
  readonly finalPrice: string;
}
export interface JointForm {
  readonly jointCost: string;
  readonly products: readonly ProductRow[];
}
type NumberField = JointProductField | "furtherCost" | "finalPrice";
export type ProductField = NumberField | "name";

/** Teaching sample MA-18 (FAMA-44), the same numbers as `@erp/core/textbook` `ma18Inputs`. */
const ma18Form = {
  jointCost: "120000.00",
  products: [
    { quantity: "6000", splitPrice: "20.00", furtherCost: "30000.00", finalPrice: "28.00" },
    { quantity: "4000", splitPrice: "15.00", furtherCost: "", finalPrice: "" },
  ],
} as const;

/** The form without names: exactly what the core and the ✦ request receive (D1130 ⑤). */
export const coreInput = (form: JointForm): JointProductsInput => ({
  jointCost: form.jointCost,
  products: form.products.map(({ quantity, splitPrice, furtherCost, finalPrice }) => ({
    quantity,
    splitPrice,
    further: furtherCost === "" && finalPrice === "" ? null : { cost: furtherCost, finalPrice },
  })),
});

/** A core issue path as the form's field key, e.g. `products.0.furtherCost`. */
function formKey(path: JointProductsPath) {
  if (path.length !== 4) return path.join(".");
  const [, index, , field] = path;
  return `products.${index}.${field === "cost" ? "furtherCost" : field}`;
}

const bigintAsText = (_key: string, value: unknown) =>
  typeof value === "bigint" ? `${value}` : value;

/**
 * The business key (S59 rule 11): the company, the joint cost and each product's quantity and
 * prices in cents, in input order and without names, so "28" and "28.00" are one key. Input with
 * field issues keys as typed.
 */
export function businessKey(company: string, input: JointProductsInput): string {
  const valid = calculateJointProducts(input).status !== "fieldIssues";
  return `${company} ${JSON.stringify(valid ? jointProductsBasis(input) : input, bigintAsText)}`;
}

/** Each filled field's problem by its path, e.g. `products.0.finalPrice`; a row's own is `products.0`. */
function issuesByPath(input: JointProductsInput) {
  const calculated = calculateJointProducts(input);
  const issues = new Map<string, JointProductsFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required") issues.set(formKey(path), code);
  return { calculated, issues };
}

/**
 * FAMA-44 (D1130): MA-18's form, calculated in the browser as it is typed with the same core
 * function the `jointProducts` scope runs on the server. `result` is undefined while a field is
 * empty or wrong; `issues` names only the filled fields and the rows that are wrong.
 */
export function useJointProducts(names: readonly string[]) {
  const [params, setParams] = useSearchParams();
  const nextId = useRef(0);
  const blankRow = (): ProductRow => ({
    id: nextId.current++,
    name: "",
    quantity: "",
    splitPrice: "",
    furtherCost: "",
    finalPrice: "",
  });
  const sample = (): JointForm => ({
    jointCost: ma18Form.jointCost,
    products: ma18Form.products.map((row, i) => ({
      ...row,
      id: nextId.current++,
      name: names[i] ?? "",
    })),
  });
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-18` is the first state.
  const [form, setForm] = useState<JointForm>(() =>
    params.get("sample") === "MA-18"
      ? sample()
      : { jointCost: "", products: [blankRow(), blankRow()] },
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-18") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const input = coreInput(form);
  const { calculated, issues } = issuesByPath(input);
  const count = form.products.length;
  return {
    form,
    input,
    issues,
    result: calculated.status === "fieldIssues" ? undefined : calculated,
    canAdd: count < MAX_PRODUCTS,
    canRemove: count > MIN_PRODUCTS,
    setJointCost: (value: string) => setForm((f) => ({ ...f, jointCost: value.trim() })),
    /** A name is kept as typed (page only); every number is trimmed. */
    setProduct: (rowId: number, field: ProductField, value: string) =>
      setForm((f) => ({
        ...f,
        products: f.products.map((row) =>
          row.id === rowId ? { ...row, [field]: field === "name" ? value : value.trim() } : row,
        ),
      })),
    addProduct: () =>
      setForm((f) =>
        f.products.length < MAX_PRODUCTS ? { ...f, products: [...f.products, blankRow()] } : f,
      ),
    removeProduct: (index: number) =>
      setForm((f) =>
        f.products.length > MIN_PRODUCTS
          ? { ...f, products: f.products.filter((_, i) => i !== index) }
          : f,
      ),
    loadSample: () => setForm(sample()),
  };
}

export type JointProductsState = ReturnType<typeof useJointProducts>;
