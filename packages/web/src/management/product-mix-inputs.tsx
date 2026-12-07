import {
  type ProductMixField,
  type ProductMixIssueCode,
  type ProductMixProduct,
  productMixLimit,
  productMixProductFields,
} from "@erp/core/contracts/product-mix";
import type { Language } from "../ui/labels.ts";
import { useFocusAfterChange } from "../ui/use-focus-after-change.ts";
import { decimalText } from "./page-text.ts";
import type { ProductMixText } from "./product-mix-labels.ts";
import { type ProductMixState, productSpot } from "./use-product-mix.ts";

type Props = { state: ProductMixState; language: Language; t: ProductMixText };
type Message = (field: ProductMixField, code: ProductMixIssueCode) => string;

/** The message for a field's problem; "too large" names the field's limit, grouped by language. */
const issueText =
  ({ language, t }: Omit<Props, "state">): Message =>
  (field, code) =>
    code === "too_large" && field !== "label"
      ? t("productMix.issue.too_large", { limit: decimalText(productMixLimit(field), language) })
      : t(`productMix.issue.${code}`);

/** One input with its problem right below it, read out by `role="alert"` (D993 AC3). */
function Field({
  id,
  label,
  field,
  value,
  code,
  message,
  onChange,
}: {
  id: string;
  label: string;
  field: ProductMixField;
  value: string;
  code: ProductMixIssueCode | undefined;
  message: Message;
  onChange: (value: string) => void;
}) {
  const issueId = `${id}-issue`;
  return (
    <>
      <input
        id={id}
        aria-label={label}
        inputMode={field === "label" ? "text" : field === "maxDemand" ? "numeric" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? issueId : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {message(field, code)}
        </span>
      )}
    </>
  );
}

/** The hours available and the fixed costs: they hold for the whole set, so sit above the table. */
function WholeFields({ state, language, t }: Props) {
  return (
    <div className="product-mix-whole">
      {(["capacity", "fixedCosts"] as const).map((field) => (
        <div key={field} className="product-mix-field">
          <label htmlFor={`product-mix-${field}`}>{t(`productMix.${field}`)}</label>
          <Field
            id={`product-mix-${field}`}
            label={t(`productMix.${field}`)}
            field={field}
            value={state.inputs[field]}
            code={state.issues.get(field)}
            message={issueText({ language, t })}
            onChange={(value) => state.setWhole(field, value)}
          />
        </div>
      ))}
    </div>
  );
}

/** One product: its name, its four figures and the button that removes it. */
function ProductRow({
  product,
  index,
  state,
  language,
  t,
  onRemove,
}: Props & { product: ProductMixProduct; index: number; onRemove: () => void }) {
  const row = t("productMix.rowN", { row: index + 1 });
  return (
    <tr>
      {productMixProductFields.map((field) => (
        <td key={field} className={field === "label" ? undefined : "num"}>
          <Field
            id={`product-mix-${index + 1}-${field}`}
            label={t("productMix.fieldOf", { row, field: t(`productMix.${field}`) })}
            field={field}
            value={product[field]}
            code={state.issues.get(productSpot(index + 1, field))}
            message={issueText({ language, t })}
            onChange={(value) => state.setProductField(index, field, value)}
          />
        </td>
      ))}
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={t("productMix.removeRow", { row })}
          onClick={onRemove}
        >
          {t("productMix.remove")}
        </button>
      </td>
    </tr>
  );
}

/** The products, the add button and the product-count problem. */
function ProductTable({ state, language, t }: Props) {
  const { add, focusNewRow, focusAdd } = useFocusAfterChange(
    state.inputs.products.length,
    "product-mix",
    "label",
  );
  return (
    <div className="product-mix-stack">
      <div className="grid-wrap scroll-hint">
        <table className="grid product-mix-table product-mix-inputs-table">
          <caption>{t("productMix.products")}</caption>
          <thead>
            <tr>
              {productMixProductFields.map((field) => (
                <th key={field} scope="col" className={field === "label" ? undefined : "num"}>
                  {t(`productMix.${field}`)}
                </th>
              ))}
              <th scope="col">
                <span className="visually-hidden">{t("productMix.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {state.inputs.products.map((product, index) => (
              <ProductRow
                // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position; values are controlled.
                key={index}
                {...{ product, index, state, language, t }}
                onRemove={() => {
                  focusAdd();
                  state.removeProduct(index);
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
            state.addProduct();
          }}
        >
          {t("productMix.addRow")}
        </button>
        {!state.canAdd && <span className="product-mix-note">{t("productMix.maxRows")}</span>}
        {state.noProducts && (
          <span className="ui-error-text" role="alert">
            {t("productMix.issue.products_out_of_range")}
          </span>
        )}
      </div>
    </div>
  );
}

/** FAMA-24 (D993): the whole-set fields, the product table and the MA-12 sample button. */
export function ProductMixInputs(props: Props) {
  const { state, t } = props;
  return (
    <section className="card product-mix-inputs" aria-labelledby="product-mix-inputs">
      <h3 id="product-mix-inputs">{t("productMix.inputs")}</h3>
      <p className="product-mix-note">{t("productMix.assumptions")}</p>
      <WholeFields {...props} />
      <ProductTable {...props} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("productMix.sample")}
        </button>
      </div>
    </section>
  );
}
