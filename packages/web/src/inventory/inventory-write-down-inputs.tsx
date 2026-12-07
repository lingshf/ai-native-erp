import {
  type InventoryWriteDownField,
  type InventoryWriteDownIssueCode,
  type InventoryWriteDownItem,
  inventoryWriteDownFields,
} from "@erp/core/contracts/inventory-write-down";
import { useFocusAfterChange } from "../ui/use-focus-after-change.ts";
import type { InventoryWriteDownText } from "./inventory-write-down-labels.ts";
import { type InventoryWriteDownState, issueSpot } from "./use-inventory-write-down.ts";

type Props = { state: InventoryWriteDownState; t: InventoryWriteDownText };

/** One input with its problem right below it, read out by `role="alert"` (D979). */
function Field({
  id,
  label,
  field,
  value,
  code,
  t,
  onChange,
}: {
  id: string;
  label: string;
  field: InventoryWriteDownField;
  value: string;
  code: InventoryWriteDownIssueCode | undefined;
  t: InventoryWriteDownText;
  onChange: (value: string) => void;
}) {
  const issueId = `${id}-issue`;
  return (
    <>
      <input
        id={id}
        aria-label={label}
        inputMode={field === "label" ? "text" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? issueId : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {t(`writeDown.issue.${code}`)}
        </span>
      )}
    </>
  );
}

/** One inventory item: its name, its five amounts and the button that removes it. */
function ItemRow({
  item,
  index,
  state,
  t,
  onRemove,
}: Props & { item: InventoryWriteDownItem; index: number; onRemove: () => void }) {
  const row = t("writeDown.rowN", { row: index + 1 });
  return (
    <tr>
      {inventoryWriteDownFields.map((field) => (
        <td key={field} className={field === "label" ? undefined : "num"}>
          <Field
            id={`write-down-${index + 1}-${field}`}
            label={t("writeDown.fieldOf", { row, field: t(`writeDown.${field}`) })}
            field={field}
            value={item[field]}
            code={state.issues.get(issueSpot(field, index + 1))}
            t={t}
            onChange={(value) => state.setItem(index, field, value)}
          />
        </td>
      ))}
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={t("writeDown.removeRow", { row })}
          onClick={onRemove}
        >
          {t("writeDown.remove")}
        </button>
      </td>
    </tr>
  );
}

/** FAMA-22 (D979): the inventory items, the add button and the item-count problem. */
export function ItemInputTable({ state, t }: Props) {
  const count = state.inputs.items.length;
  const { add, focusNewRow, focusAdd } = useFocusAfterChange(count, "write-down", "label");
  const countIssue = state.issues.get(issueSpot());
  return (
    <div className="write-down-stack">
      <div className="grid-wrap scroll-hint">
        <table className="grid write-down-table write-down-inputs-table">
          <caption>{t("writeDown.items")}</caption>
          <thead>
            <tr>
              {inventoryWriteDownFields.map((field) => (
                <th key={field} scope="col" className={field === "label" ? undefined : "num"}>
                  {t(`writeDown.${field}`)}
                </th>
              ))}
              <th scope="col">
                <span className="visually-hidden">{t("writeDown.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {state.inputs.items.map((item, index) => (
              <ItemRow
                // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position; values are controlled.
                key={index}
                {...{ item, index, state, t }}
                onRemove={() => {
                  focusAdd();
                  state.removeItem(index);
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
            focusNewRow();
            state.addItem();
          }}
        >
          {t("writeDown.addRow")}
        </button>
        {!state.canAdd && <span className="write-down-note">{t("writeDown.maxRows")}</span>}
        {countIssue && (
          <span className="ui-error-text" role="alert">
            {t("writeDown.issue.items_out_of_range")}
          </span>
        )}
      </div>
    </div>
  );
}
