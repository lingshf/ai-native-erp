import { useEffect, useRef } from "react";
import type {
  InventoryCostingField,
  InventoryCostingIssueCode,
  InventoryMovement,
} from "@erp/core/contracts/inventory-costing";
import type { InventoryCostingKey, InventoryCostingText } from "./inventory-costing-labels.ts";
import {
  type InventoryCostingState,
  issueSpot,
  type MovementField,
  type OpeningField,
} from "./use-inventory-costing.ts";

type Props = { state: InventoryCostingState; t: InventoryCostingText };
const ID = "inventory-costing";

/** The message for a field's problem; the range and the whole-number rule differ by field. */
function issueKey(field: InventoryCostingField, code: InventoryCostingIssueCode) {
  const quantity = field === "openingQuantity" || field === "quantity";
  if (code === "invalid_quantity" && quantity) return `costing.issue.invalid_quantity.${field}`;
  if (code === "too_large") return `costing.issue.too_large.${quantity ? "quantity" : "amount"}`;
  return `costing.issue.${code}` as InventoryCostingKey;
}

/** One input with its problem right below it, read out by `role="alert"` (D958 AC 3). */
function Field({
  id,
  label,
  field,
  value,
  code,
  t,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  field: InventoryCostingField;
  value: string;
  code: InventoryCostingIssueCode | undefined;
  t: InventoryCostingText;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const issueId = `${id}-issue`;
  return (
    <>
      <input
        id={id}
        aria-label={label}
        inputMode={field === "label" ? "text" : "decimal"}
        required={!disabled}
        disabled={disabled}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? issueId : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {t(issueKey(field, code) as InventoryCostingKey)}
        </span>
      )}
    </>
  );
}

/** A labelled field outside the table: the opening stock and the month's revenue. */
export function OpeningInput({ field, state, t }: Props & { field: OpeningField }) {
  const id = `${ID}-${field}`;
  return (
    <div className="inventory-costing-field">
      <label htmlFor={id}>{t(`costing.${field}`)}</label>
      <Field
        id={id}
        label={t(`costing.${field}`)}
        field={field}
        value={state.inputs[field]}
        code={state.issues.get(issueSpot(field))}
        t={t}
        onChange={(value) => state.setOpening(field, value)}
      />
    </div>
  );
}

type PendingFocus = { target: "label"; row: number } | { target: "add" };

/**
 * Keyboard users keep their place (D953): a new row takes the focus on its label, and removing a
 * row hands the focus to the add button, which is never disabled right after a removal. A new row
 * is awaited by its number: an effect of an earlier commit, run late, must not take it.
 */
function useFocusAfterChange(count: number) {
  const pending = useRef<PendingFocus | undefined>(undefined);
  const add = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const next = pending.current;
    if (next?.target === "label" && next.row !== count) return;
    if (next?.target === "label") document.getElementById(`${ID}-${count}-label`)?.focus();
    if (next?.target === "add") add.current?.focus();
    pending.current = undefined;
  }, [count]);
  return { add, focusNext: (next: PendingFocus) => (pending.current = next) };
}

const isNumber = (field: string) => field === "quantity" || field === "unitCost";
const columns = ["label", "kind", "quantity", "unitCost"] as const;

/** One movement: label, type, quantity and unit cost — disabled for an issue — and remove. */
function MovementRow({
  movement,
  index,
  state,
  t,
  onRemove,
}: Props & { movement: InventoryMovement; index: number; onRemove: () => void }) {
  const row = t("costing.rowN", { row: index + 1 });
  const fieldLabel = (field: (typeof columns)[number]) =>
    t("costing.fieldOf", { row, field: t(`costing.${field}`) });
  // An issue beyond the stock is shown under that row's quantity (D958 AC 3).
  const code = (field: MovementField) =>
    state.issues.get(issueSpot(field, index + 1)) ??
    (field === "quantity" ? state.issues.get(issueSpot(undefined, index + 1)) : undefined);
  const input = (field: MovementField) => (
    <Field
      id={`${ID}-${index + 1}-${field}`}
      label={fieldLabel(field)}
      field={field}
      value={movement[field]}
      code={code(field)}
      t={t}
      disabled={field === "unitCost" && movement.kind === "issue"}
      onChange={(value) => state.setMovement(index, field, value)}
    />
  );
  return (
    <tr>
      <td>{input("label")}</td>
      <td>
        <select
          aria-label={fieldLabel("kind")}
          value={movement.kind}
          onChange={(event) => state.setMovement(index, "kind", event.target.value)}
        >
          <option value="purchase">{t("costing.kind.purchase")}</option>
          <option value="issue">{t("costing.kind.issue")}</option>
        </select>
      </td>
      <td className="num">{input("quantity")}</td>
      <td className="num">{input("unitCost")}</td>
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={t("costing.removeRow", { row })}
          onClick={onRemove}
        >
          {t("costing.remove")}
        </button>
      </td>
    </tr>
  );
}

/** FAMA-20 (D958): the month's receipts and issues, the add button and the row-count problem. */
export function MovementTable({ state, t }: Props) {
  const count = state.inputs.movements.length;
  const { add, focusNext } = useFocusAfterChange(count);
  const countIssue = state.issues.get(issueSpot());
  return (
    <div className="inventory-costing-movements">
      <div className="grid-wrap scroll-hint">
        <table className="grid inventory-costing-table">
          <caption>{t("costing.movements")}</caption>
          <thead>
            <tr>
              {columns.map((field) => (
                <th key={field} scope="col" className={isNumber(field) ? "num" : undefined}>
                  {t(`costing.${field}`)}
                </th>
              ))}
              <th scope="col">
                <span className="visually-hidden">{t("costing.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {state.inputs.movements.map((movement, index) => (
              <MovementRow
                // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position; values are controlled.
                key={index}
                {...{ movement, index, state, t }}
                onRemove={() => {
                  focusNext({ target: "add" });
                  state.removeMovement(index);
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
          disabled={!state.canAdd}
          onClick={() => {
            focusNext({ target: "label", row: count + 1 });
            state.addMovement();
          }}
        >
          {t("costing.addRow")}
        </button>
        {!state.canAdd && <span className="inventory-costing-note">{t("costing.maxRows")}</span>}
        {countIssue && (
          <span className="ui-error-text" role="alert">
            {t("costing.issue.movements_out_of_range")}
          </span>
        )}
      </div>
    </div>
  );
}
