import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateInventoryWriteDown,
  INVENTORY_WRITE_DOWN_MAX_ITEMS,
  type InventoryWriteDownField,
  type InventoryWriteDownInputs,
  type InventoryWriteDownIssue,
  type InventoryWriteDownIssueCode,
  type InventoryWriteDownItem,
} from "@erp/core/contracts/inventory-write-down";

/** Teaching sample FA-9 (FAMA-22), the same numbers as `@erp/core/textbook` `fa9InventoryWriteDown.inputs`. */
export const fa9Inputs: InventoryWriteDownInputs = {
  items: [
    {
      label: "钢笔礼盒",
      cost: "48000.00",
      sellingPrice: "60000.00",
      costToComplete: "0.00",
      sellingCosts: "3000.00",
      existingAllowance: "0.00",
    },
    {
      label: "过季台历",
      cost: "36000.00",
      sellingPrice: "30000.00",
      costToComplete: "0.00",
      sellingCosts: "1836.45",
      existingAllowance: "2000.00",
    },
    {
      label: "待装订笔记本",
      cost: "25000.00",
      sellingPrice: "32000.00",
      costToComplete: "4500.00",
      sellingCosts: "1600.00",
      existingAllowance: "3000.00",
    },
  ],
};
const blankItem: InventoryWriteDownItem = {
  label: "",
  cost: "",
  sellingPrice: "",
  costToComplete: "",
  sellingCosts: "",
  existingAllowance: "",
};

/** Where an issue is shown: an item's field (`2-cost`) or the item count. */
export const issueSpot = (field?: InventoryWriteDownField, row?: number) =>
  row === undefined ? "items" : `${row}-${field}`;

function typedValue(inputs: InventoryWriteDownInputs, { row, field }: InventoryWriteDownIssue) {
  if (row === undefined || field === undefined) return "-";
  return inputs.items[row - 1]?.[field] ?? "";
}

/** Each issue by its spot; an empty field is not yet an error, so its issue is left out. */
function issuesBySpot(
  inputs: InventoryWriteDownInputs,
  issues: readonly InventoryWriteDownIssue[],
) {
  return new Map<string, InventoryWriteDownIssueCode>(
    issues.flatMap((issue) =>
      typedValue(inputs, issue) === "" ? [] : [[issueSpot(issue.field, issue.row), issue.code]],
    ),
  );
}

/**
 * FAMA-22 (D979): 1..8 inventory items, calculated in the browser as they are typed with the same
 * core function the `inventoryWriteDown` interpret scope runs on the server. Numbers are kept
 * without surrounding spaces, an item's name as typed.
 */
export function useInventoryWriteDown() {
  const [params, setParams] = useSearchParams();
  // As FA-7 (FLAKE-16, D962): the deep link `?sample=FA-9` is the first state, never written over
  // what the user has typed; the effect only takes it out of the address.
  const [inputs, setInputs] = useState<InventoryWriteDownInputs>(() =>
    params.get("sample") === "FA-9" ? fa9Inputs : { items: [blankItem] },
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-9") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const setItems = (
    change: (items: readonly InventoryWriteDownItem[]) => InventoryWriteDownItem[],
  ) => setInputs((current) => ({ items: change(current.items) }));
  const calculated = calculateInventoryWriteDown(inputs);
  return {
    inputs,
    setItem: (index: number, field: InventoryWriteDownField, value: string) =>
      setItems((items) =>
        items.map((item, at) =>
          at === index ? { ...item, [field]: field === "label" ? value : value.trim() } : item,
        ),
      ),
    canAdd: inputs.items.length < INVENTORY_WRITE_DOWN_MAX_ITEMS,
    addItem: () => setItems((items) => [...items, blankItem]),
    removeItem: (index: number) => setItems((items) => items.filter((_item, at) => at !== index)),
    loadSample: () => setInputs(fa9Inputs),
    issues: issuesBySpot(inputs, calculated.status === "invalid" ? calculated.issues : []),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type InventoryWriteDownState = ReturnType<typeof useInventoryWriteDown>;
