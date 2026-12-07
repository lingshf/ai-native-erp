import type { KeepOrDropFigures } from "@erp/core/contracts/keep-or-drop";
import type { Language } from "../ui/labels.ts";
import type { KeepOrDropText } from "./keep-or-drop-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = { result: KeepOrDropFigures; language: Language; t: KeepOrDropText };
type ProductRow = keyof KeepOrDropFigures["product"];

/** The product's profit from revenue down to operating profit, in the textbook's order. */
const productRows = [
  "revenue",
  "variableCost",
  "contributionMargin",
  "avoidableFixedCost",
  "segmentMargin",
  "allocatedFixedCost",
  "operatingProfit",
] as const satisfies readonly ProductRow[];
/** Never colour alone (D980 AC3): each decision has its own word and its own sign. */
const decisionIcons = { keep: "✔", drop: "✖", indifferent: "=" } as const;

/** The product's P&L, each row with its one-line basis; scrolls with a sticky first column. */
function ProductTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint keep-or-drop-frame">
      <table className="grid keep-or-drop-product">
        <caption>{t("keepOrDrop.productTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("keepOrDrop.column.item")}</th>
            <th scope="col" className="num">
              {t("keepOrDrop.column.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {productRows.map((row) => (
            <tr key={row} className={row === "segmentMargin" ? "keep-or-drop-total" : undefined}>
              <th scope="row">
                {t(`keepOrDrop.row.${row}`)}
                <span className="keep-or-drop-basis">{t(`keepOrDrop.row.${row}Basis`)}</span>
              </th>
              <td className="num">{decimalText(result.product[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The decision in large type with its sign, and the change in company profit on dropping. */
function Decision({ result, language, t }: Shown) {
  const { decision } = result;
  return (
    <div className={`card keep-or-drop-decision keep-or-drop-${decision}`} role="status">
      <span>{t("keepOrDrop.decision")}</span>
      <strong className="keep-or-drop-figure">
        <span aria-hidden="true">{decisionIcons[decision]} </span>
        {t(`keepOrDrop.decision.${decision}`)}
      </strong>
      {decision === "indifferent" && <span>{t("keepOrDrop.decisionNote.indifferent")}</span>}
      <span>{t("keepOrDrop.change", { change: decimalText(result.change, language) })}</span>
    </div>
  );
}

/** The company's operating profit if the product is kept and if it is dropped, side by side. */
function CompanyTable({ result, language, t }: Shown) {
  const { keep, drop } = result.companyProfit;
  return (
    <div className="card grid-wrap keep-or-drop-company">
      <table className="grid keep-or-drop-company-table">
        <caption>{t("keepOrDrop.companyTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("keepOrDrop.column.item")}</th>
            <th scope="col" className="num">
              {t("keepOrDrop.column.keep")}
            </th>
            <th scope="col" className="num">
              {t("keepOrDrop.column.drop")}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{t("keepOrDrop.row.companyProfit")}</th>
            <td className="num">{decimalText(keep, language)}</td>
            <td className="num">{decimalText(drop, language)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-23 (D980): the product's P&L, the decision and the company profit either way; teaching mode
 * adds the principles of segment margin, avoidable and allocated cost, and opportunity cost.
 */
export function KeepOrDropResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { t } = shown;
  return (
    <>
      <ProductTable {...shown} />
      <Decision {...shown} />
      <CompanyTable {...shown} />
      {teaching && (
        <section className="card keep-or-drop-principles" aria-labelledby="keep-or-drop-principles">
          <h4 id="keep-or-drop-principles">{t("keepOrDrop.principlesTitle")}</h4>
          <p>{t("keepOrDrop.principlesSegment")}</p>
          <p>{t("keepOrDrop.principlesAvoidable")}</p>
          <p>{t("keepOrDrop.principlesOpportunity")}</p>
        </section>
      )}
    </>
  );
}
