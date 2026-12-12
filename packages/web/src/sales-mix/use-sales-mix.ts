import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  blankProduct,
  businessKey,
  coreInput,
  emptyForm,
  issuesByPath,
  ma22Form,
  type ProductRow,
  rowBounds,
  type SalesMixForm,
  type UnkeyedForm,
} from "./sales-mix-form.ts";

export { businessKey };

const SAMPLE = "MA-22";
type Setter = (change: (form: SalesMixForm) => SalesMixForm) => void;
export type ProductField = "price" | "variableCost" | "mix";

/**
 * The products' editor: whether a product can be added or removed, and the changes. Adding and
 * removing return the position of the row that takes the focus afterwards — the new row, or the
 * one before the removed row (the new first row when the first is removed) — and undefined when
 * nothing changed (S64 rules 24 and 26, D1174 operations 1–2).
 */
function productEditor(form: SalesMixForm, setForm: Setter, nextId: () => number) {
  const { products } = form;
  const update = (change: (rows: readonly ProductRow[]) => readonly ProductRow[]) =>
    setForm((f) => ({ ...f, products: change(f.products) }));
  return {
    rows: products,
    canAdd: products.length < rowBounds.max,
    canRemove: products.length > rowBounds.min,
    set: (rowId: number, field: ProductField, value: string) =>
      update((all) =>
        all.map((row) => (row.id === rowId ? { ...row, [field]: value.trim() } : row)),
      ),
    add: () => {
      if (products.length >= rowBounds.max) return undefined;
      const row = { ...blankProduct, id: nextId() };
      update((all) => [...all, row]);
      return products.length;
    },
    remove: (index: number) => {
      if (products.length <= rowBounds.min) return undefined;
      update((all) => all.filter((_, i) => i !== index));
      return Math.max(index - 1, 0);
    },
  };
}

/**
 * FAMA-53 (D1174): MA-22's form, calculated in the browser as it is typed with the same core
 * function the `salesMix` scope runs on the server — once per render, here, the result's owner
 * (S62 rule 30). `result` is undefined while a field is empty or wrong; `issues` names the filled
 * fields' problems by path.
 */
export function useSalesMix() {
  const [params, setParams] = useSearchParams();
  const lastId = useRef(0);
  const keyed = (form: UnkeyedForm): SalesMixForm => ({
    ...form,
    products: form.products.map((row) => ({ ...row, id: lastId.current++ })),
  });
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-22` is the first state.
  const [form, setForm] = useState(() =>
    keyed(params.get("sample") === SAMPLE ? ma22Form : emptyForm),
  );
  useEffect(() => {
    if (params.get("sample") !== SAMPLE) return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const input = coreInput(form);
  const { calculated, issues } = issuesByPath(input);
  const setField = (field: "fixedCosts" | "targetProfit") => (value: string) =>
    setForm((f) => ({ ...f, [field]: value.trim() }));
  return {
    form,
    input,
    issues,
    result: calculated.status === "calculated" ? calculated : undefined,
    setFixedCosts: setField("fixedCosts"),
    setTargetProfit: setField("targetProfit"),
    products: productEditor(form, setForm, () => lastId.current++),
    loadSample: () => setForm(keyed(ma22Form)),
  };
}

export type SalesMixState = ReturnType<typeof useSalesMix>;
