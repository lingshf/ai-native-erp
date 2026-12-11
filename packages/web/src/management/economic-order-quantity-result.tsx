import type { EconomicOrderQuantityClaims } from "@erp/core/contracts/economic-order-quantity-claims";
import type {
  EconomicOrderQuantityCustom as Custom,
  EconomicOrderQuantityFigures,
} from "@erp/core/contracts/economic-order-quantity";
import type { Language } from "../ui/labels.ts";
import type { EoqText } from "./economic-order-quantity-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = {
  result: EconomicOrderQuantityFigures;
  claims: EconomicOrderQuantityClaims;
  customQuantity: string;
  language: Language;
  t: EoqText;
};
type CostRow = "orderingCost" | "holdingCost" | "safetyStockCost" | "total";
const costRows = ["orderingCost", "holdingCost", "safetyStockCost", "total"] as const;

/** The notes whose claim holds, in the order given; each claim decided once, in the core. */
function Notes({ notes }: { notes: readonly (string | false)[] }) {
  const shown = notes.filter((note): note is string => note !== false);
  if (shown.length === 0) return null;
  return (
    <ul className="eoq-notes">
      {shown.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
}

/** Label and value rows in one two-column table. */
function Figures({ rows, label }: { rows: readonly (readonly [string, string])[]; label: string }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid eoq-table" aria-labelledby={label}>
        <tbody>
          {rows.map(([name, value]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td className="num">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Q* for explanation, the whole sizes compared, Q and the orders a year; why this whole size. */
function Quantity({ result, claims, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <>
      <p className="eoq-note">{t("eoq.star", { star: amount(result.star) })}</p>
      <Figures
        label="eoq-results"
        rows={[
          [t("eoq.candidates"), result.candidates.map(amount).join(" / ")],
          [t("eoq.quantity"), amount(result.quantity)],
          [t("eoq.orders"), amount(result.orders)],
        ]}
      />
      <Notes
        notes={[
          claims.ordersOne && t("eoq.note.belowOne"),
          claims.comparesNeighbours && t("eoq.note.neighbours"),
          claims.tieTakesSmaller && t("eoq.note.tie"),
        ]}
      />
    </>
  );
}

/** A custom size's figure for one cost row; safety stock costs the same whatever the order size. */
const customCost = (row: CostRow, result: EconomicOrderQuantityFigures, custom: Custom) =>
  row === "safetyStockCost" ? result.safetyStockCost : custom[row];

/** The annual cost at Q beside a custom size's when there is one, and what the custom size costs more. */
function Costs({ result, claims, customQuantity, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  const { custom } = result;
  const more = custom && claims.customCostsMore ? custom.extra : undefined;
  return (
    <>
      <div className="card grid-wrap scroll-hint">
        <table className="grid eoq-table eoq-costs-table" aria-labelledby="eoq-costs">
          <thead>
            <tr>
              <th scope="col">{t("eoq.column.item")}</th>
              <th scope="col" className="num">
                {t("eoq.column.eoq", { q: amount(result.quantity) })}
              </th>
              {custom && (
                <th scope="col" className="num">
                  {t("eoq.column.custom", { q: amount(customQuantity) })}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {costRows.map((row) => (
              <tr key={row} className={row === "total" ? "eoq-total" : undefined}>
                <th scope="row">{t(`eoq.row.${row}`)}</th>
                <td className="num">{amount(result[row])}</td>
                {custom && <td className="num">{amount(customCost(row, result, custom))}</td>}
              </tr>
            ))}
            {custom && (
              <tr>
                <th scope="row">{t("eoq.row.extra")}</th>
                <td className="num">—</td>
                <td className={more ? "num eoq-extra" : "num"}>{amount(custom.extra)}</td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="eoq-note eoq-table-note">{t("eoq.rounding")}</p>
      </div>
      <Notes
        notes={[
          claims.costsBalanced && t("eoq.note.balanced"),
          claims.safetyStockAddsCost &&
            t("eoq.note.safety", { cost: amount(result.safetyStockCost) }),
          more !== undefined &&
            t("eoq.note.more", { q: amount(customQuantity), extra: amount(more) }),
          claims.customSameToTheCent && t("eoq.note.same"),
        ]}
      />
    </>
  );
}

/** The lead-time demand and the reorder point, rounded up when that demand is not whole. */
function ReorderPoint({ result, claims, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <>
      <Figures
        label="eoq-reorder"
        rows={[
          [t("eoq.leadDemand"), amount(result.leadDemand)],
          [t("eoq.reorderPoint"), amount(result.reorderPoint)],
        ]}
      />
      <Notes notes={[claims.leadDemandRoundedUp && t("eoq.note.roundedUp")]} />
    </>
  );
}

/** FAMA-49 (D1142): the order quantity, the annual costs and the reorder point, in the answer's order. */
export function EconomicOrderQuantityResult(props: Shown) {
  return (
    <div className="eoq-results-body">
      <Quantity {...props} />
      <h4 id="eoq-costs">{props.t("eoq.costs")}</h4>
      <Costs {...props} />
      <h4 id="eoq-reorder">{props.t("eoq.reorder")}</h4>
      <ReorderPoint {...props} />
    </div>
  );
}
