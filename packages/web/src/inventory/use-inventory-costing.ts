import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  INVENTORY_COSTING_MAX_MOVEMENTS,
  type InventoryCostingField,
  type InventoryCostingInputs,
  type InventoryCostingIssue,
  type InventoryCostingIssueCode,
  type InventoryMovement,
  type InventoryMovementKind,
  calculateInventoryCosting,
} from "@erp/core/contracts/inventory-costing";

type OpeningField = "openingQuantity" | "openingUnitCost" | "salesRevenue";
type MovementField = "label" | "quantity" | "unitCost";

const purchase = (label: string, quantity: string, unitCost: string): InventoryMovement => ({
  label,
  kind: "purchase",
  quantity,
  unitCost,
});
const issue = (label: string, quantity: string): InventoryMovement => ({
  label,
  kind: "issue",
  quantity,
  unitCost: "",
});
/** Teaching sample FA-8 (FAMA-20), the same numbers as `@erp/core/textbook` `fa8InventoryCosting.inputs`. */
export const fa8Inputs: InventoryCostingInputs = {
  openingQuantity: "200",
  openingUnitCost: "50.00",
  movements: [
    purchase("3/5", "300", "52.00"),
    issue("3/10", "400"),
    purchase("3/18", "480", "55.00"),
    issue("3/25", "350"),
  ],
  salesRevenue: "52500.00",
};
const blankMovement = purchase("", "", "");
const blankInputs: InventoryCostingInputs = {
  openingQuantity: "",
  openingUnitCost: "",
  movements: [blankMovement],
  salesRevenue: "",
};

/**
 * Where an issue is shown: an opening field or the revenue, a movement's field (`2-quantity`), a
 * whole movement that issues more than is in stock (`2-row`), or the movement count.
 */
export const issueSpot = (field?: InventoryCostingField, row?: number) =>
  row === undefined ? (field ?? "movements") : `${row}-${field ?? "row"}`;

function typedValue(inputs: InventoryCostingInputs, { row, field }: InventoryCostingIssue) {
  if (field === undefined) return "-";
  if (row === undefined) return inputs[field as OpeningField];
  return inputs.movements[row - 1]?.[field as keyof InventoryMovement] ?? "";
}

/** Each issue by its spot; an empty field is not yet an error, so its issue is left out. */
function issuesBySpot(inputs: InventoryCostingInputs, issues: readonly InventoryCostingIssue[]) {
  return new Map<string, InventoryCostingIssueCode>(
    issues.flatMap((issue) =>
      typedValue(inputs, issue) === "" ? [] : [[issueSpot(issue.field, issue.row), issue.code]],
    ),
  );
}

/** A movement after one edit: an issue carries no unit cost, so choosing "issue" clears it. */
function edited(
  movement: InventoryMovement,
  field: MovementField | "kind",
  value: string,
): InventoryMovement {
  if (field === "kind") {
    const kind: InventoryMovementKind = value === "issue" ? "issue" : "purchase";
    return { ...movement, kind, unitCost: kind === "issue" ? "" : movement.unitCost };
  }
  return { ...movement, [field]: field === "label" ? value : value.trim() };
}

/**
 * FAMA-20 (D958): the opening stock, 1..20 movements in order and the month's revenue, calculated
 * in the browser as they are typed with the same core function the `inventoryCosting` interpret
 * scope runs on the server. Numbers are kept without surrounding spaces, a label as typed.
 */
export function useInventoryCosting() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-8` is the first state, so the page
  // shows the sample from its first render; the effect below only takes `sample` out of the address.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-8" ? fa8Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-8") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const setMovements = (
    movements: (current: readonly InventoryMovement[]) => readonly InventoryMovement[],
  ) => setInputs((current) => ({ ...current, movements: movements(current.movements) }));
  const calculated = calculateInventoryCosting(inputs);
  return {
    inputs,
    setOpening: (field: OpeningField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    setMovement: (index: number, field: MovementField | "kind", value: string) =>
      setMovements((movements) =>
        movements.map((movement, at) => (at === index ? edited(movement, field, value) : movement)),
      ),
    canAdd: inputs.movements.length < INVENTORY_COSTING_MAX_MOVEMENTS,
    addMovement: () => setMovements((movements) => [...movements, blankMovement]),
    removeMovement: (index: number) =>
      setMovements((movements) => movements.filter((_movement, at) => at !== index)),
    loadSample: () => setInputs(fa8Inputs),
    issues: issuesBySpot(inputs, calculated.status === "invalid" ? calculated.issues : []),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type InventoryCostingState = ReturnType<typeof useInventoryCosting>;
export type { MovementField, OpeningField };
