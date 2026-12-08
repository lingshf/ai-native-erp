import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  calculateDeferredTax,
  DEFERRED_TAX_MAX_ROWS,
  type DeferredTaxInputs,
  type DeferredTaxIssue,
  type DeferredTaxIssueCode,
  type DeferredTaxRowField,
  type DeferredTaxRowInputs,
  type DeferredTaxWholeField,
  deferredTaxDuplicateIssues,
  deferredTaxFieldIssues,
} from "@erp/core/contracts/deferred-tax";

const row = (
  item: string,
  openingCarrying: string,
  openingTaxBase: string,
  closingCarrying: string,
  closingTaxBase: string,
): DeferredTaxRowInputs => ({
  item,
  openingCarrying,
  openingTaxBase,
  closingCarrying,
  closingTaxBase,
});

/** Teaching sample FA-11 (FAMA-28), the same numbers as `@erp/core/textbook` `fa11DeferredTax.inputs`. */
export const fa11Inputs: DeferredTaxInputs = {
  taxRate: "25.00",
  accountingProfit: "1000000.00",
  nonDeductibleExpenses: "20000.00",
  exemptIncome: "10000.00",
  items: [
    row("receivable", "380000.00", "400000.00", "450000.00", "500000.00"),
    row("fixedAsset", "800000.00", "760000.00", "700000.00", "600000.00"),
    row("provision", "0.00", "0.00", "80000.00", "0.00"),
    row("tradingFinancialAsset", "200000.00", "200000.00", "240000.00", "200000.00"),
  ],
};
const blankRow = row("", "", "", "", "");
const blankInputs: DeferredTaxInputs = {
  taxRate: "",
  accountingProfit: "",
  nonDeductibleExpenses: "",
  exemptIncome: "",
  items: [blankRow],
};

/** Where an issue is shown: a whole-set field, or `${row}-${field}` for an item's field. */
export type DeferredTaxSpot = DeferredTaxWholeField | `${number}-${DeferredTaxRowField}`;
export const rowSpot = (at: number, field: DeferredTaxRowField): DeferredTaxSpot =>
  `${at}-${field}`;

const spotOf = ({ row: at, field }: DeferredTaxIssue): DeferredTaxSpot | undefined => {
  if (field === undefined) return undefined;
  return at === undefined
    ? (field as DeferredTaxWholeField)
    : rowSpot(at, field as DeferredTaxRowField);
};

/**
 * Each field's problem, then each repeated item, so a repeat shows even while other fields are
 * still blank. An empty field is not yet an error; the result simply waits for it.
 */
function issuesBySpot(inputs: DeferredTaxInputs): Map<DeferredTaxSpot, DeferredTaxIssueCode> {
  const typed = ({ row: at, field }: DeferredTaxIssue) =>
    at === undefined
      ? inputs[field as DeferredTaxWholeField] !== ""
      : inputs.items[at - 1]?.[field as DeferredTaxRowField] !== "";
  const issues = [...deferredTaxFieldIssues(inputs), ...deferredTaxDuplicateIssues(inputs)];
  return new Map(
    issues.flatMap((issue) => {
      const spot = spotOf(issue);
      return spot && typed(issue) ? [[spot, issue.code] as const] : [];
    }),
  );
}

/**
 * FAMA-28 (D1025): four whole-set fields and one row per item (1 to 5), calculated in the browser
 * as they are typed with the same core function the `deferredTax` interpret scope runs on the
 * server.
 */
export function useDeferredTax() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-11` is the first state.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-11" ? fa11Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-11") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const setItems = (change: (items: readonly DeferredTaxRowInputs[]) => DeferredTaxRowInputs[]) =>
    setInputs((current) => ({ ...current, items: change(current.items) }));
  const calculated = calculateDeferredTax(inputs);
  return {
    inputs,
    setWhole: (field: DeferredTaxWholeField, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    setRowField: (index: number, field: DeferredTaxRowField, value: string) =>
      setItems((items) =>
        items.map((item, at) => (at === index ? { ...item, [field]: value.trim() } : item)),
      ),
    addRow: () => setItems((items) => [...items, blankRow]),
    removeRow: (index: number) => setItems((items) => items.filter((_item, at) => at !== index)),
    loadSample: () => setInputs(fa11Inputs),
    canAdd: inputs.items.length < DEFERRED_TAX_MAX_ROWS,
    // The 1..5 count rule: removing every row is the only way to break it on this page.
    noRows: inputs.items.length === 0,
    issues: issuesBySpot(inputs),
    result: calculated.status === "invalid" ? undefined : calculated,
  };
}

export type DeferredTaxState = ReturnType<typeof useDeferredTax>;
