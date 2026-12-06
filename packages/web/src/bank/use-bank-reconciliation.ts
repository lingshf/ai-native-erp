import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BANK_RECONCILIATION_MAX_ITEMS,
  type BankReconciliationBalance,
  type BankReconciliationInputs,
  type BankReconciliationIssue,
  type BankReconciliationIssueCode,
  type BankReconciliationItem,
  type BankReconciliationTable,
  calculateBankReconciliation,
} from "@erp/core/contracts/bank-reconciliation";

/** Teaching sample FA-6 (FAMA-16), the same numbers as `@erp/core/textbook` `fa6BankReconciliation.inputs`. */
export const fa6Inputs: BankReconciliationInputs = {
  bookBalance: "52000.00",
  bankBalance: "60300.00",
  bankCreditsNotBooked: [
    { memo: "银行代收货款", amount: "12000.00" },
    { memo: "存款利息", amount: "300.00" },
  ],
  bankDebitsNotBooked: [
    { memo: "代扣水电费", amount: "2100.00" },
    { memo: "手续费", amount: "200.00" },
  ],
  depositsInTransit: [{ memo: "送存转账支票", amount: "8000.00" }],
  outstandingPayments: [
    { memo: "开出支票 No.101", amount: "4500.00" },
    { memo: "开出支票 No.102", amount: "1800.00" },
  ],
};
const blankInputs: BankReconciliationInputs = {
  bookBalance: "",
  bankBalance: "",
  bankCreditsNotBooked: [],
  bankDebitsNotBooked: [],
  depositsInTransit: [],
  outstandingPayments: [],
};
const blankItem: BankReconciliationItem = { memo: "", amount: "" };

/** Where an issue is shown: a balance, an item's field (`depositsInTransit-2-memo`) or a table. */
export const issueSpot = (
  at: BankReconciliationBalance | BankReconciliationTable,
  row?: number,
  field?: keyof BankReconciliationItem,
) => (row === undefined ? at : `${at}-${row}-${field}`);

function typedValue(inputs: BankReconciliationInputs, issue: BankReconciliationIssue) {
  const { table, row, field } = issue;
  if (!table) return inputs[field as BankReconciliationBalance];
  if (row === undefined) return "-";
  return inputs[table][row - 1]?.[field as keyof BankReconciliationItem] ?? "";
}

/** Each issue by its spot; an empty field is not yet an error, so its issue is left out. */
function issuesBySpot(
  inputs: BankReconciliationInputs,
  issues: readonly BankReconciliationIssue[],
) {
  return new Map<string, BankReconciliationIssueCode>(
    issues.flatMap((issue) => {
      if (typedValue(inputs, issue) === "") return [];
      const { table, row, field, code } = issue;
      const spot = table
        ? issueSpot(table, row, field as keyof BankReconciliationItem)
        : issueSpot(field as BankReconciliationBalance);
      return [[spot, code] as const];
    }),
  );
}

/**
 * FAMA-16 (D935): two balances and four tables of reconciling items, calculated in the browser as
 * they are typed with the same core function the `bankReconciliation` interpret scope runs on the
 * server. Each table holds 0..10 items; an amount is kept without surrounding spaces, a memo as typed.
 */
export function useBankReconciliation() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=FA-6` is the first state, so the page
  // shows the sample from its first render; the prefill happens only once, and later user actions
  // are never overwritten. The effect below only takes `sample` out of the address.
  const [inputs, setInputs] = useState(() =>
    params.get("sample") === "FA-6" ? fa6Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "FA-6") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const setTable = (
    table: BankReconciliationTable,
    items: (current: readonly BankReconciliationItem[]) => readonly BankReconciliationItem[],
  ) => setInputs((current) => ({ ...current, [table]: items(current[table]) }));
  const calculated = calculateBankReconciliation(inputs);
  return {
    inputs,
    setBalance: (field: BankReconciliationBalance, value: string) =>
      setInputs((current) => ({ ...current, [field]: value.trim() })),
    setItem: (
      table: BankReconciliationTable,
      index: number,
      field: keyof BankReconciliationItem,
      value: string,
    ) =>
      setTable(table, (items) =>
        items.map((item, at) =>
          at === index ? { ...item, [field]: field === "amount" ? value.trim() : value } : item,
        ),
      ),
    canAdd: (table: BankReconciliationTable) =>
      inputs[table].length < BANK_RECONCILIATION_MAX_ITEMS,
    addItem: (table: BankReconciliationTable) => setTable(table, (items) => [...items, blankItem]),
    removeItem: (table: BankReconciliationTable, index: number) =>
      setTable(table, (items) => items.filter((_item, at) => at !== index)),
    loadSample: () => setInputs(fa6Inputs),
    issues: issuesBySpot(inputs, calculated.status === "invalid" ? calculated.issues : []),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type BankReconciliationState = ReturnType<typeof useBankReconciliation>;
