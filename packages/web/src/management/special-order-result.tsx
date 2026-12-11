import { type SpecialOrderFigures, specialOrderClaims } from "@erp/core/contracts/special-order";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import type { SpecialOrderText } from "./special-order-labels.ts";

type Shown = { result: SpecialOrderFigures; language: Language; t: SpecialOrderText };

const incrementalRows = [
  "revenue",
  "variableCost",
  "specificFixedCost",
  "opportunityCost",
  "profit",
] as const;
/** Never colour alone (D945 AC3): each decision has its own word and its own sign. */
const decisionIcons = { accept: "✓", reject: "✗", indifferent: "=" } as const;

/** One sentence on capacity above the table; a displacement is said in words. */
function CapacityNote({
  result,
  language,
  t,
  withinCapacity,
}: Shown & { withinCapacity: boolean }) {
  const spare = decimalText(result.spareCapacity, language);
  return withinCapacity ? (
    <p className="special-order-note">{t("specialOrder.spare", { spare })}</p>
  ) : (
    <p className="special-order-displaced" role="note">
      {t("specialOrder.displaced", {
        spare,
        displaced: decimalText(result.displacedUnits, language),
      })}
    </p>
  );
}

/** The five incremental rows, each with its one-line basis. */
function IncrementalTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap">
      <table className="grid special-order-incremental">
        <caption>{t("specialOrder.incrementalTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("specialOrder.column.item")}</th>
            <th scope="col" className="num">
              {t("specialOrder.column.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {incrementalRows.map((row) => (
            <tr key={row} className={row === "profit" ? "special-order-total" : undefined}>
              <th scope="row">
                {t(`specialOrder.row.${row}`)}
                <span className="special-order-basis">{t(`specialOrder.row.${row}Basis`)}</span>
              </th>
              <td className="num">{decimalText(result.incremental[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The decision in large type with its sign, and the minimum acceptable price, rounded once. */
function Decision({ result, language, t }: Shown) {
  const { decision } = result;
  return (
    <div className={`card special-order-decision special-order-${decision}`} role="status">
      <span>{t("specialOrder.decision")}</span>
      <strong className="special-order-figure">
        <span aria-hidden="true">{decisionIcons[decision]} </span>
        {t(`specialOrder.decision.${decision}`)}
      </strong>
      {decision === "indifferent" && <span>{t("specialOrder.decisionNote.indifferent")}</span>}
      <span>
        {t("specialOrder.minimumPrice", { price: decimalText(result.minimumPrice, language) })}
      </span>
      <span className="special-order-note">{t("specialOrder.rounding")}</span>
    </div>
  );
}

/** Both columns carry the same fixed cost, marked irrelevant; scrolls with a sticky first column. */
function ProfitTable({ result, language, t }: Shown) {
  const n = (value: string) => decimalText(value, language);
  const { fixedCost, withoutOrder, withOrder } = result.profit;
  return (
    <div className="card grid-wrap scroll-hint special-order-frame">
      <table className="grid special-order-profit">
        <caption>{t("specialOrder.profitTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("specialOrder.column.item")}</th>
            <th scope="col" className="num">
              {t("specialOrder.column.without")}
            </th>
            <th scope="col" className="num">
              {t("specialOrder.column.with")}
            </th>
            <th scope="col" className="num">
              {t("specialOrder.column.difference")}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              {t("specialOrder.row.fixedCost")}
              <span className="special-order-basis">{t("specialOrder.irrelevant")}</span>
            </th>
            <td className="num">{n(fixedCost)}</td>
            <td className="num">{n(fixedCost)}</td>
            <td className="num">{n("0.00")}</td>
          </tr>
          <tr className="special-order-total">
            <th scope="row">{t("specialOrder.row.operatingProfit")}</th>
            <td className="num">{n(withoutOrder)}</td>
            <td className="num">{n(withOrder)}</td>
            <td className="num">{n(result.incremental.profit)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-19 (D945): the capacity sentence, the incremental table, the decision and the profit
 * comparison; a negative opportunity cost is explained, and teaching mode adds the principles.
 */
export function SpecialOrderResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { t } = shown;
  const { withinCapacity, negativeOpportunity } = specialOrderClaims(shown.result);
  return (
    <>
      <CapacityNote {...shown} withinCapacity={withinCapacity} />
      <IncrementalTable {...shown} />
      {negativeOpportunity && (
        <p className="special-order-note">{t("specialOrder.negativeOpportunity")}</p>
      )}
      <Decision {...shown} />
      <ProfitTable {...shown} />
      {teaching && (
        <section
          className="card special-order-principles"
          aria-labelledby="special-order-principles"
        >
          <h4 id="special-order-principles">{t("specialOrder.principlesTitle")}</h4>
          <p>{t("specialOrder.principlesRelevant")}</p>
          <p>{t("specialOrder.principlesOpportunity")}</p>
          <p>{t("specialOrder.principlesIrrelevant")}</p>
        </section>
      )}
    </>
  );
}
