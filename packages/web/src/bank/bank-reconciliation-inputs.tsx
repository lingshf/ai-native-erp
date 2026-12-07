import { useEffect, useRef } from "react";
import {
  type BankReconciliationIssueCode,
  type BankReconciliationItem,
  type BankReconciliationTable,
  bankReconciliationTables,
} from "@erp/core/contracts/bank-reconciliation";
import type { BankReconciliationText } from "./bank-reconciliation-labels.ts";
import { type BankReconciliationState, issueSpot } from "./use-bank-reconciliation.ts";

type Props = { state: BankReconciliationState; t: BankReconciliationText };

/** One input with its problem right below it, read out by `role="alert"` (D935 AC3). */
function Field({
  id,
  label,
  value,
  code,
  decimal,
  t,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  code: BankReconciliationIssueCode | undefined;
  decimal: boolean;
  t: BankReconciliationText;
  onChange: (value: string) => void;
}) {
  const issueId = `${id}-issue`;
  return (
    <>
      <input
        id={id}
        aria-label={label}
        inputMode={decimal ? "decimal" : "text"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? issueId : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {t(`bankReconciliation.issue.${code}`)}
        </span>
      )}
    </>
  );
}

/** The book and the bank balance; either may be negative (an overdraft). */
export function BalanceFields({ state, t }: Props) {
  return (
    <div className="bank-reconciliation-balances">
      {(["bookBalance", "bankBalance"] as const).map((field) => (
        <div className="bank-reconciliation-balance" key={field}>
          <label htmlFor={`bank-reconciliation-${field}`}>{t(`bankReconciliation.${field}`)}</label>
          <Field
            id={`bank-reconciliation-${field}`}
            label={t(`bankReconciliation.${field}`)}
            value={state.inputs[field]}
            code={state.issues.get(issueSpot(field))}
            decimal
            t={t}
            onChange={(value) => state.setBalance(field, value)}
          />
        </div>
      ))}
      <p className="bank-reconciliation-note">{t("bankReconciliation.balancesNote")}</p>
    </div>
  );
}

type PendingFocus = { target: "memo"; row: number } | { target: "add" };

/**
 * Keyboard users keep their place: a new row takes the focus on its memo, and removing a row hands
 * the focus to the table's add button, which is never disabled right after a removal. The new row
 * is awaited by its number (D953): an effect of an earlier commit, run late, must not take it.
 */
function useFocusAfterChange(table: BankReconciliationTable, count: number) {
  const pending = useRef<PendingFocus | undefined>(undefined);
  const add = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const next = pending.current;
    if (next?.target === "memo" && next.row !== count) return;
    if (next?.target === "memo")
      document.getElementById(`bank-reconciliation-${table}-${count}-memo`)?.focus();
    if (next?.target === "add") add.current?.focus();
    pending.current = undefined;
  }, [table, count]);
  const focusNext = (target: PendingFocus["target"]) =>
    (pending.current = target === "memo" ? { target, row: count + 1 } : { target });
  return { add, focusNext };
}

type TableProps = Props & { table: BankReconciliationTable; name: string };

/** One reconciling item: its memo and amount, and the button that removes it. */
function ItemRow({
  table,
  name,
  item,
  index,
  state,
  t,
  onRemove,
}: TableProps & { item: BankReconciliationItem; index: number; onRemove: () => void }) {
  const row = t("bankReconciliation.itemN", { row: index + 1 });
  const field = (key: "memo" | "amount") => ({
    id: `bank-reconciliation-${table}-${index + 1}-${key}`,
    label: t("bankReconciliation.fieldOf", {
      table: name,
      row,
      field: t(`bankReconciliation.${key}`),
    }),
    value: item[key],
    code: state.issues.get(issueSpot(table, index + 1, key)),
    decimal: key === "amount",
    t,
    onChange: (value: string) => state.setItem(table, index, key, value),
  });
  return (
    <tr>
      <td>
        <Field {...field("memo")} />
      </td>
      <td className="num">
        <Field {...field("amount")} />
      </td>
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={t("bankReconciliation.removeItem", { table: name, row })}
          onClick={onRemove}
        >
          {t("bankReconciliation.remove")}
        </button>
      </td>
    </tr>
  );
}

/** FAMA-16 (D935): one table of reconciling items, its add button and its whole-table problem. */
function ItemsTable({ table, state, t }: Props & { table: BankReconciliationTable }) {
  const name = t(`bankReconciliation.table.${table}`);
  const count = state.inputs[table].length;
  const { add, focusNext } = useFocusAfterChange(table, count);
  const tableIssue = state.issues.get(issueSpot(table));
  const adjusts = t(`bankReconciliation.adjusts.${table}`);
  return (
    <div className="bank-reconciliation-items">
      <div className="grid-wrap scroll-hint">
        <table className="grid bank-reconciliation-table">
          <caption>{t("bankReconciliation.tableCaption", { table: name, adjusts })}</caption>
          <thead>
            <tr>
              <th scope="col">{t("bankReconciliation.memo")}</th>
              <th scope="col" className="num">
                {t("bankReconciliation.amount")}
              </th>
              <th scope="col">
                <span className="visually-hidden">{t("bankReconciliation.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {count === 0 && (
              <tr>
                <td colSpan={3}>{t("bankReconciliation.none")}</td>
              </tr>
            )}
            {state.inputs[table].map((item, index) => (
              <ItemRow
                // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position; values are controlled.
                key={index}
                {...{ table, name, item, index, state, t }}
                onRemove={() => {
                  focusNext("add");
                  state.removeItem(table, index);
                }}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="ui-form-actions">
        <button
          ref={add}
          type="button"
          className="btn btn-secondary"
          aria-label={t("bankReconciliation.addTo", { table: name })}
          disabled={!state.canAdd(table)}
          onClick={() => {
            focusNext("memo");
            state.addItem(table);
          }}
        >
          {t("bankReconciliation.addItem")}
        </button>
        {!state.canAdd(table) && (
          <span className="bank-reconciliation-note">{t("bankReconciliation.maxRows")}</span>
        )}
        {tableIssue && (
          <span className="ui-error-text" role="alert">
            {t(`bankReconciliation.issue.${tableIssue}`)}
          </span>
        )}
      </div>
    </div>
  );
}

/** The four tables in the textbook's order: the book side's two, then the bank side's two. */
export function ItemTables({ state, t }: Props) {
  return bankReconciliationTables.map((table) => (
    <ItemsTable key={table} table={table} state={state} t={t} />
  ));
}
