import type { MakeOrBuyFigures } from "@erp/core/contracts/make-or-buy";
import type { Language } from "../ui/labels.ts";
import type { MakeOrBuyText } from "./make-or-buy-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = {
  result: MakeOrBuyFigures;
  purchasePrice: string;
  language: Language;
  t: MakeOrBuyText;
};
type Row =
  | "variableCost"
  | "avoidableFixedCost"
  | "opportunityCost"
  | "purchaseCost"
  | "relevantCost";
interface Amounts {
  readonly row: Row;
  readonly make?: string;
  readonly buy?: string;
}

/** Each relevant-cost row's make and buy amounts; a cost the option does not incur is left out. */
function relevantRows({ make, buy }: MakeOrBuyFigures): readonly Amounts[] {
  return [
    { row: "variableCost", make: make.variableCost },
    { row: "avoidableFixedCost", make: make.avoidableFixedCost },
    { row: "opportunityCost", make: make.opportunityCost },
    { row: "purchaseCost", buy: buy.purchaseCost },
    { row: "relevantCost", make: make.relevantCost, buy: buy.purchaseCost },
  ];
}
/** Never colour alone (D959 AC3): each decision has its own word and its own sign. */
const decisionIcons = { make: "⚙", buy: "🛒", indifferent: "=" } as const;

/** The make and buy columns, each row with its one-line basis; scrolls with a sticky first column. */
function RelevantTable({ result, language, t }: Shown) {
  const amount = (value: string | undefined) =>
    value === undefined ? (
      <span className="make-or-buy-none">{t("makeOrBuy.notApplicable")}</span>
    ) : (
      decimalText(value, language)
    );
  return (
    <div className="card grid-wrap scroll-hint make-or-buy-frame">
      <table className="grid make-or-buy-relevant">
        <caption>{t("makeOrBuy.relevantTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("makeOrBuy.column.item")}</th>
            <th scope="col" className="num">
              {t("makeOrBuy.column.make")}
            </th>
            <th scope="col" className="num">
              {t("makeOrBuy.column.buy")}
            </th>
          </tr>
        </thead>
        <tbody>
          {relevantRows(result).map(({ row, make, buy }) => (
            <tr key={row} className={row === "relevantCost" ? "make-or-buy-total" : undefined}>
              <th scope="row">
                {t(`makeOrBuy.row.${row}`)}
                <span className="make-or-buy-basis">{t(`makeOrBuy.row.${row}Basis`)}</span>
              </th>
              <td className="num">{amount(make)}</td>
              <td className="num">{amount(buy)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The decision in large type with its sign, the difference and the highest acceptable price. */
function Decision({ result, language, t }: Shown) {
  const { decision } = result;
  return (
    <div className={`card make-or-buy-decision make-or-buy-${decision}`} role="status">
      <span>{t("makeOrBuy.decision")}</span>
      <strong className="make-or-buy-figure">
        <span aria-hidden="true">{decisionIcons[decision]} </span>
        {t(`makeOrBuy.decision.${decision}`)}
      </strong>
      {decision === "indifferent" && <span>{t("makeOrBuy.decisionNote.indifferent")}</span>}
      <span>
        {t("makeOrBuy.difference", { difference: decimalText(result.difference, language) })}
      </span>
      <span>
        {t("makeOrBuy.maximumPrice", {
          price: decimalText(result.maximumPurchasePrice, language),
        })}
      </span>
    </div>
  );
}

/** The full unit cost beside the purchase price, the allocated cost marked irrelevant. */
function FullCostTable({ result, purchasePrice, language, t }: Shown) {
  const { allocatedFixedCost, total, unitCost } = result.fullCost;
  const rows = [
    ["fullCost", total],
    ["fullUnitCost", unitCost],
    ["purchasePrice", purchasePrice],
  ] as const;
  return (
    <div className="card grid-wrap make-or-buy-full">
      <table className="grid make-or-buy-full-table">
        <caption>{t("makeOrBuy.fullTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("makeOrBuy.column.item")}</th>
            <th scope="col" className="num">
              {t("makeOrBuy.column.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              {t("makeOrBuy.row.allocatedFixedCost")}
              <span className="make-or-buy-basis">{t("makeOrBuy.irrelevant")}</span>
            </th>
            <td className="num">{decimalText(allocatedFixedCost, language)}</td>
          </tr>
          {rows.map(([row, value]) => (
            <tr key={row}>
              <th scope="row">{t(`makeOrBuy.row.${row}`)}</th>
              <td className="num">{decimalText(value, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="make-or-buy-note">{t("makeOrBuy.fullNote")}</p>
    </div>
  );
}

/**
 * FAMA-21 (D959): the relevant cost table, the decision and the full cost comparison; teaching mode
 * adds the principles of relevant, opportunity and irrelevant costs.
 */
export function MakeOrBuyResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { t } = shown;
  return (
    <>
      <RelevantTable {...shown} />
      <Decision {...shown} />
      <FullCostTable {...shown} />
      <p className="make-or-buy-note">{t("makeOrBuy.rounding")}</p>
      {teaching && (
        <section className="card make-or-buy-principles" aria-labelledby="make-or-buy-principles">
          <h4 id="make-or-buy-principles">{t("makeOrBuy.principlesTitle")}</h4>
          <p>{t("makeOrBuy.principlesRelevant")}</p>
          <p>{t("makeOrBuy.principlesOpportunity")}</p>
          <p>{t("makeOrBuy.principlesIrrelevant")}</p>
        </section>
      )}
    </>
  );
}
