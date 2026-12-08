import {
  deferredTaxAmountFields,
  deferredTaxItems,
  type DeferredTaxRowField,
  type DeferredTaxRowInputs,
  deferredTaxWholeFields,
} from "@erp/core/contracts/deferred-tax";
import { useFocusAfterChange } from "../ui/use-focus-after-change.ts";
import { Field, Issue } from "./deferred-tax-field.tsx";
import type { DeferredTaxText } from "./deferred-tax-labels.ts";
import { type DeferredTaxState, rowSpot } from "./use-deferred-tax.ts";

type Props = { state: DeferredTaxState; t: DeferredTaxText };

/** The rate, the profit and the two permanent differences: they hold for the whole set. */
function WholeFields({ state, t }: Props) {
  return (
    <fieldset className="deferred-tax-whole">
      <legend>{t("deferredTax.block.profit")}</legend>
      {deferredTaxWholeFields.map((field) => (
        <div key={field} className="deferred-tax-field">
          <label htmlFor={`deferred-tax-${field}`}>{t(`deferredTax.field.${field}`)}</label>
          <Field
            id={`deferred-tax-${field}`}
            label={t(`deferredTax.field.${field}`)}
            field={field}
            value={state.inputs[field]}
            code={state.issues.get(field)}
            t={t}
            onChange={(value) => state.setWhole(field, value)}
          />
        </div>
      ))}
    </fieldset>
  );
}

/** One item: which item it is, its four amounts and the button that removes it. */
function ItemRow({
  item,
  index,
  state,
  t,
  onRemove,
}: Props & { item: DeferredTaxRowInputs; index: number; onRemove: () => void }) {
  const row = t("deferredTax.rowN", { row: index + 1 });
  const id = (field: DeferredTaxRowField) => `deferred-tax-${index + 1}-${field}`;
  const label = (field: DeferredTaxRowField) =>
    t("deferredTax.fieldOf", { row, field: t(`deferredTax.column.${field}`) });
  const code = (field: DeferredTaxRowField) => state.issues.get(rowSpot(index + 1, field));
  return (
    <tr>
      <td>
        <select
          id={id("item")}
          aria-label={label("item")}
          required
          aria-invalid={code("item") ? true : undefined}
          aria-describedby={code("item") ? `${id("item")}-issue` : undefined}
          value={item.item}
          onChange={(event) => state.setRowField(index, "item", event.target.value)}
        >
          <option value="">{t("deferredTax.chooseItem")}</option>
          {deferredTaxItems.map((name) => (
            <option key={name} value={name}>
              {t(`deferredTax.item.${name}`)}
            </option>
          ))}
        </select>
        <Issue id={`${id("item")}-issue`} field="item" code={code("item")} t={t} />
      </td>
      {deferredTaxAmountFields.map((field) => (
        <td key={field} className="num">
          <Field
            id={id(field)}
            label={label(field)}
            field={field}
            value={item[field]}
            code={code(field)}
            t={t}
            onChange={(value) => state.setRowField(index, field, value)}
          />
        </td>
      ))}
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={t("deferredTax.removeRow", { row })}
          onClick={onRemove}
        >
          {t("deferredTax.remove")}
        </button>
      </td>
    </tr>
  );
}

/** The items, the add button and the row-count problem. */
function ItemTable({ state, t }: Props) {
  const { add, focusNewRow, focusAdd } = useFocusAfterChange(
    state.inputs.items.length,
    "deferred-tax",
    "item",
  );
  return (
    <div className="deferred-tax-stack">
      <div className="grid-wrap scroll-hint">
        <table className="grid deferred-tax-table deferred-tax-items">
          <caption>{t("deferredTax.itemsTable")}</caption>
          <thead>
            <tr>
              {(["item", ...deferredTaxAmountFields] as const).map((field) => (
                <th key={field} scope="col" className={field === "item" ? undefined : "num"}>
                  {t(`deferredTax.column.${field}`)}
                </th>
              ))}
              <th scope="col">
                <span className="visually-hidden">{t("deferredTax.column.actions")}</span>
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
                  state.removeRow(index);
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
            state.addRow();
          }}
        >
          {t("deferredTax.addRow")}
        </button>
        {!state.canAdd && <span className="deferred-tax-note">{t("deferredTax.maxRows")}</span>}
        {state.noRows && (
          <span className="ui-error-text" role="alert">
            {t("deferredTax.issue.items_out_of_range")}
          </span>
        )}
      </div>
    </div>
  );
}

/** FAMA-28 (D1025): the assumptions, the whole-set fields, the item table and the FA-11 sample. */
export function DeferredTaxInputsCard(props: Props) {
  const { state, t } = props;
  return (
    <section className="card deferred-tax-inputs" aria-labelledby="deferred-tax-inputs">
      <h3 id="deferred-tax-inputs">{t("deferredTax.inputs")}</h3>
      <Assumptions t={t} />
      <WholeFields {...props} />
      <ItemTable {...props} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("deferredTax.sample")}
        </button>
      </div>
    </section>
  );
}

const assumptions = ["method", "rate", "recognise", "gross", "profitOrLoss", "taxLoss"] as const;

/** D1025's assumptions, listed on the page. */
function Assumptions({ t }: { t: DeferredTaxText }) {
  return (
    <div className="deferred-tax-note">
      <p>{t("deferredTax.assumptionsTitle")}</p>
      <ul>
        {assumptions.map((key) => (
          <li key={key}>{t(`deferredTax.assumption.${key}`)}</li>
        ))}
      </ul>
    </div>
  );
}
