import type { Language } from "../ui/labels.ts";
import { type FieldKind, NumberInput, productLabel } from "./joint-products-field.tsx";
import type { JointText } from "./joint-products-labels.ts";
import type { JointProductsState, ProductRow } from "./use-joint-products.ts";

type Shown = { state: JointProductsState; language: Language; t: JointText };

/** A product's number fields in form order; the processing two are optional as a pair. */
const numberFields = [
  { field: "quantity", kind: "quantity", required: true },
  { field: "splitPrice", kind: "price", required: true },
  { field: "furtherCost", kind: "cost", required: false },
  { field: "finalPrice", kind: "price", required: false },
] as const satisfies readonly { field: string; kind: FieldKind; required: boolean }[];

/** One joint product: name (page only), its four numbers, the row's problem and its remove button. */
function ProductFields({
  row,
  index,
  state,
  language,
  t,
}: Shown & { row: ProductRow; index: number }) {
  const id = `joint-j${index}`;
  const shown = productLabel(index, row.name);
  const rowIssue = state.issues.get(`products.${index}`);
  return (
    <fieldset className="joint-row">
      <legend>{shown}</legend>
      <div className="joint-field">
        <label htmlFor={`${id}-name`}>{t("joint.field.name")}</label>
        <input
          id={`${id}-name`}
          maxLength={20}
          value={row.name}
          onChange={(event) => state.setProduct(row.id, "name", event.target.value)}
        />
      </div>
      {numberFields.map(({ field, kind, required }) => (
        <NumberInput
          key={field}
          id={`${id}-${field}`}
          label={t(`joint.field.${field}`)}
          kind={kind}
          required={required}
          value={row[field]}
          code={state.issues.get(`products.${index}.${field}`)}
          language={language}
          t={t}
          onChange={(value) => state.setProduct(row.id, field, value)}
        />
      ))}
      {rowIssue && (
        <p className="ui-error-text joint-row-issue" role="alert">
          {t(`joint.issue.${rowIssue}`, { code: shown })}
        </p>
      )}
      <div className="joint-row-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canRemove}
          onClick={() => state.removeProduct(index)}
        >
          {t("joint.remove", { code: shown })}
        </button>
      </div>
    </fieldset>
  );
}

/** FAMA-44 (D1130): the joint cost, two or three joint products, and MA-18. */
export function JointProductsInputsCard({ state, language, t }: Shown) {
  return (
    <section className="card joint-inputs" aria-labelledby="joint-inputs">
      <h3 id="joint-inputs">{t("joint.inputs")}</h3>
      <NumberInput
        id="joint-cost"
        label={t("joint.jointCost")}
        kind="cost"
        value={state.form.jointCost}
        code={state.issues.get("jointCost")}
        language={language}
        t={t}
        onChange={state.setJointCost}
      />
      <section className="joint-products" aria-labelledby="joint-products">
        <h4 id="joint-products">{t("joint.products")}</h4>
        <p className="joint-note">{t("joint.furtherNote")}</p>
        {state.form.products.map((row, index) => (
          <ProductFields
            key={row.id}
            row={row}
            index={index}
            state={state}
            language={language}
            t={t}
          />
        ))}
      </section>
      <div className="ui-form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAdd}
          onClick={state.addProduct}
        >
          {t("joint.add")}
        </button>
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("joint.sample")}
        </button>
      </div>
    </section>
  );
}
