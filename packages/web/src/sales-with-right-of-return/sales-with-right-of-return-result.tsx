import {
  type SalesWithRightOfReturnFigures,
  type SalesWithRightOfReturnInput,
  type SalesWithRightOfReturnRuleCode,
  salesWithRightOfReturnClaimFigures,
  salesWithRightOfReturnClaimText,
} from "@erp/core/contracts/sales-with-right-of-return";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  SalesWithRightOfReturnKey,
  SalesWithRightOfReturnText,
} from "./sales-with-right-of-return-labels.ts";

type Shown = {
  result: SalesWithRightOfReturnFigures;
  input: SalesWithRightOfReturnInput;
  language: Language;
  t: SalesWithRightOfReturnText;
};

/** The six fixed scope notes (口径), in the spec's order, shown under the footnote. */
const scopeNotes = [
  "swr.scope.netOfTax",
  "swr.scope.rates",
  "swr.scope.oneDate",
  "swr.scope.returnAsset",
  "swr.scope.trade",
  "swr.scope.rounding",
] as const satisfies readonly SalesWithRightOfReturnKey[];

/** One row: its label, then the left column's value and the right column's. */
type Row = readonly [SalesWithRightOfReturnKey, string, string];

/** One table: a titled `grid` with an item column and two figure columns, each row headed by its label. */
function FigureTable({
  title,
  columns,
  rows,
  strong,
  language,
  t,
}: Pick<Shown, "language" | "t"> & {
  title: SalesWithRightOfReturnKey;
  columns: readonly [SalesWithRightOfReturnKey, SalesWithRightOfReturnKey];
  rows: readonly Row[];
  strong: readonly SalesWithRightOfReturnKey[];
}) {
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid swr-table" aria-label={t(title)}>
          <thead>
            <tr>
              <th scope="col">{t("swr.item")}</th>
              {columns.map((column) => (
                <th key={column} scope="col" className="num">
                  {t(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...values]) => (
              <tr key={label} className={strong.includes(label) ? "swr-strong" : undefined}>
                <th scope="row">{t(label)}</th>
                {values.map((value, column) => (
                  <td key={columns[column]} className="num">
                    {decimalText(value, language)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Table 1: the refund liability and the return asset from the sale to the end of returns. */
function RefundTable({ result, ...shown }: Shown) {
  const rows: readonly Row[] = [
    ["swr.row.atSale", result.refundLiabilityAtSale, result.returnAssetAtSale],
    ["swr.row.change", result.refundLiabilityChange, result.returnAssetChange],
    ["swr.row.balance", result.refundLiability, result.returnAsset],
    ["swr.row.returned", result.refundsPaid, result.returnedGoodsCost],
    ["swr.row.left", result.refundLiabilityLeft, result.returnAssetLeft],
  ];
  return (
    <FigureTable
      {...shown}
      title="swr.refund"
      columns={["swr.col.refundLiability", "swr.col.returnAsset"]}
      rows={rows}
      strong={["swr.row.balance", "swr.row.left"]}
    />
  );
}

/** Table 2: revenue and cost at each step; what is left when returns end adjusts them. */
function RevenueTable({ result, ...shown }: Shown) {
  const rows: readonly Row[] = [
    ["swr.row.atSale", result.revenueAtSale, result.costAtSale],
    ["swr.row.change", result.revenueChange, result.costChange],
    ["swr.row.settlement", result.refundLiabilityLeft, result.returnAssetLeft],
    ["swr.row.total", result.cumulativeRevenue, result.cumulativeCost],
  ];
  return (
    <FigureTable
      {...shown}
      title="swr.revenue"
      columns={["swr.col.revenue", "swr.col.cost"]}
      rows={rows}
      strong={["swr.row.total"]}
    />
  );
}

/**
 * FAMA-94 (D1352): the two tables, the two claims, the rounding footnote and the six fixed scope
 * notes. The sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27,
 * 31).
 */
export function SalesWithRightOfReturnResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const figures = salesWithRightOfReturnClaimFigures(result, input, (value) =>
    decimalText(value, language),
  );
  return (
    <div className="swr-results-body">
      <RefundTable {...shown} />
      <RevenueTable {...shown} />
      {salesWithRightOfReturnClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="swr-claim">
          {sentence}
        </p>
      ))}
      <p className="swr-note">{t("swr.rounding")}</p>
      <div className="swr-note">
        <p>{t("swr.scope")}</p>
        <ol className="swr-scope">
          {scopeNotes.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1352 ④: the broken whole-set rule, shown instead of the result. */
export function SalesWithRightOfReturnRules({
  rules,
  t,
}: {
  rules: readonly SalesWithRightOfReturnRuleCode[];
  t: SalesWithRightOfReturnText;
}) {
  return (
    <ul className="swr-rules">
      {rules.map((code) => (
        <li key={code}>{t(`swr.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
