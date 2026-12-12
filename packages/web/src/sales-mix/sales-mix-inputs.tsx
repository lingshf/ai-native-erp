import { useEffect, useRef } from "react";
import type { Language } from "../ui/labels.ts";
import { type FieldKind, fieldId, NumberInput } from "./sales-mix-field.tsx";
import type { SalesMixText } from "./sales-mix-labels.ts";
import type { ProductField, SalesMixState } from "./use-sales-mix.ts";

type Shown = { state: SalesMixState; language: Language; t: SalesMixText };
const columns = [
  { field: "price", kind: "unit", header: "sm.price" },
  { field: "variableCost", kind: "unit", header: "sm.variableCost" },
  { field: "mix", kind: "mix", header: "sm.mix" },
] as const satisfies readonly { field: ProductField; kind: FieldKind; header: string }[];

/**
 * Moves the focus after the render that shows the change (S60 rule 24): to the price field of
 * the product at an index. The clicked remove button is gone by then.
 */
function useFocusAfter() {
  const pending = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (pending.current === undefined) return;
    document.getElementById(pending.current)?.focus();
    pending.current = undefined;
  });
  return (index: number | undefined) => {
    if (index !== undefined) pending.current = fieldId(`products.${index}.price`);
  };
}

/** One product: its number as the row header, its three fields and its remove button. */
function ProductLine({
  index,
  state,
  language,
  t,
  onRemove,
}: Shown & { index: number; onRemove: () => void }) {
  const { products } = state;
  const row = products.rows[index];
  if (!row) return null;
  const header = `sm-row-${row.id}`;
  return (
    <tr>
      <th scope="row" id={header}>
        {t("sm.product", { n: index + 1 })}
      </th>
      {columns.map(({ field, kind }) => (
        <td key={field}>
          <NumberInput
            path={`products.${index}.${field}`}
            label={{ labelledBy: `${header} sm-col-${field}` }}
            kind={kind}
            value={row[field]}
            code={state.issues.get(`products.${index}.${field}`)}
            language={language}
            t={t}
            onChange={(value) => products.set(row.id, field, value)}
          />
        </td>
      ))}
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!products.canRemove}
          onClick={onRemove}
        >
          {t("sm.remove", { n: index + 1 })}
        </button>
      </td>
    </tr>
  );
}

/** FAMA-53 (D1174): the products (2 to 6) as a table of numbered rows, then the add button. */
function ProductTable(shown: Shown) {
  const { state, t } = shown;
  const focusAfter = useFocusAfter();
  const { products } = state;
  return (
    <section className="sm-group" aria-labelledby="sm-products">
      <h4 id="sm-products">{t("sm.products")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid sm-rows" aria-labelledby="sm-products">
          <thead>
            <tr>
              <th scope="col">#</th>
              {columns.map(({ field, header }) => (
                <th key={field} scope="col" id={`sm-col-${field}`}>
                  {t(header)}
                </th>
              ))}
              <td />
            </tr>
          </thead>
          <tbody>
            {products.rows.map((row, index) => (
              <ProductLine
                key={row.id}
                {...shown}
                index={index}
                onRemove={() => focusAfter(products.remove(index))}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="sm-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!products.canAdd}
          onClick={() => focusAfter(products.add())}
        >
          {t("sm.add")}
        </button>
      </div>
    </section>
  );
}

/** F and the optional T; clearing T keeps the focus in its field (D1174 operation 3). */
function CostsGroup({ state, language, t }: Shown) {
  return (
    <section className="sm-group" aria-labelledby="sm-costs">
      <h4 id="sm-costs">{t("sm.costs")}</h4>
      <p className="sm-note">{t("sm.targetNote")}</p>
      <div className="sm-fields">
        <NumberInput
          path="fixedCosts"
          label={t("sm.fixedCosts")}
          kind="amount"
          value={state.form.fixedCosts}
          code={state.issues.get("fixedCosts")}
          language={language}
          t={t}
          onChange={state.setFixedCosts}
        />
        <NumberInput
          path="targetProfit"
          label={t("sm.targetProfit")}
          kind="amount"
          value={state.form.targetProfit}
          code={state.issues.get("targetProfit")}
          language={language}
          t={t}
          onChange={state.setTargetProfit}
        />
      </div>
    </section>
  );
}

/** FAMA-53 (D1174): the fixed assumptions, the products, F and T, and MA-22. */
export function SalesMixInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card sm-inputs" aria-labelledby="sm-inputs">
      <h3 id="sm-inputs">{t("sm.inputs")}</h3>
      <ul className="sm-note sm-assumptions">
        <li>{t("sm.assume.products")}</li>
        <li>{t("sm.assume.rounding")}</li>
      </ul>
      <ProductTable {...shown} />
      <CostsGroup {...shown} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("sm.sample")}
        </button>
      </div>
    </section>
  );
}
