import {
  type CustomerLoyaltyPointsFigures,
  type CustomerLoyaltyPointsInput,
  type CustomerLoyaltyPointsRuleCode,
  customerLoyaltyPointsClaimFigures,
  customerLoyaltyPointsClaimText,
  customerLoyaltyPointsFieldText,
} from "@erp/core/contracts/customer-loyalty-points";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  CustomerLoyaltyPointsKey,
  CustomerLoyaltyPointsText,
} from "./customer-loyalty-points-labels.ts";

type Shown = {
  result: CustomerLoyaltyPointsFigures;
  input: CustomerLoyaltyPointsInput;
  language: Language;
  t: CustomerLoyaltyPointsText;
};

/** The six fixed scope notes (口径), in the spec's order, shown under the footnote. */
const scopeNotes = [
  "clp.scope.obligations",
  "clp.scope.pointsPrice",
  "clp.scope.cumulative",
  "clp.scope.prior",
  "clp.scope.excluded",
  "clp.scope.rounding",
] as const satisfies readonly CustomerLoyaltyPointsKey[];

/** The ratio column's total: the two shares always make up the whole price. */
const WHOLE_RATIO = "100.00";

type Row = readonly [CustomerLoyaltyPointsKey, ...string[]];

/** One table: a titled `grid` with an item column and figure columns, each row headed by its label. */
function FigureTable({
  title,
  columns,
  rows,
  strong = [],
  className,
  language,
  t,
}: Pick<Shown, "language" | "t"> & {
  title: CustomerLoyaltyPointsKey;
  columns: readonly CustomerLoyaltyPointsKey[];
  rows: readonly Row[];
  strong?: readonly CustomerLoyaltyPointsKey[];
  className?: string;
}) {
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table
          className={["grid", "clp-table", className].filter(Boolean).join(" ")}
          aria-label={t(title)}
        >
          <thead>
            <tr>
              <th scope="col">{t("clp.item")}</th>
              {columns.map((column) => (
                <th key={column} scope="col" className="num">
                  {t(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...values]) => (
              <tr key={label} className={strong.includes(label) ? "clp-strong" : undefined}>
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

/** The allocation table: each obligation's stand-alone price, ratio and allocated price, then the total. */
function AllocationTable({ result, input, ...shown }: Shown) {
  const goodsPrice = customerLoyaltyPointsFieldText(
    "goodsStandalonePrice",
    input.goodsStandalonePrice,
  );
  const contractPrice = customerLoyaltyPointsFieldText("contractPrice", input.contractPrice);
  const rows: readonly Row[] = [
    ["clp.row.goods", goodsPrice, result.ratios.goods, result.goodsAllocated],
    ["clp.row.points", result.pointsStandalonePrice, result.ratios.points, result.pointsAllocated],
    ["clp.row.total", result.standaloneTotal, WHOLE_RATIO, contractPrice],
  ];
  const columns = ["clp.col.standalone", "clp.col.ratio", "clp.col.allocated"] as const;
  return (
    <FigureTable
      {...shown}
      title="clp.allocation"
      columns={columns}
      rows={rows}
      className="clp-allocation"
    />
  );
}

/** The revenue table: this period's points revenue, then the contract liability at period end. */
function RevenueTable({ result, input, ...shown }: Shown) {
  const prior = customerLoyaltyPointsFieldText("priorPointsRevenue", input.priorPointsRevenue);
  const rows: readonly Row[] = [
    ["clp.row.cumulativeRevenue", result.cumulativeRevenue],
    ["clp.row.priorRevenue", prior],
    ["clp.row.currentRevenue", result.currentRevenue],
    ["clp.row.pointsAllocated", result.pointsAllocated],
    ["clp.row.lessCumulative", result.cumulativeRevenue],
    ["clp.row.contractLiability", result.contractLiability],
  ];
  const strong = ["clp.row.currentRevenue", "clp.row.contractLiability"] as const;
  return (
    <FigureTable
      {...shown}
      title="clp.revenue"
      columns={["clp.amount"]}
      rows={rows}
      strong={strong}
    />
  );
}

/**
 * FAMA-92 (D1347): the allocation and revenue tables, the two claims, the rounding footnote and
 * the six fixed scope notes. The sentences are the shared wording chosen only by `result.claims`
 * (S63 rules 23, 27, 31).
 */
export function CustomerLoyaltyPointsResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const figures = customerLoyaltyPointsClaimFigures(result, input, (value) =>
    decimalText(value, language),
  );
  return (
    <div className="clp-results-body">
      <AllocationTable {...shown} />
      <RevenueTable {...shown} />
      {customerLoyaltyPointsClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="clp-claim">
          {sentence}
        </p>
      ))}
      <p className="clp-note">{t("clp.rounding")}</p>
      <div className="clp-note">
        <p>{t("clp.scope")}</p>
        <ol className="clp-scope">
          {scopeNotes.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1347 ④: the broken whole-set rule, shown instead of the result. */
export function CustomerLoyaltyPointsRules({
  rules,
  t,
}: {
  rules: readonly CustomerLoyaltyPointsRuleCode[];
  t: CustomerLoyaltyPointsText;
}) {
  return (
    <ul className="clp-rules">
      {rules.map((code) => (
        <li key={code}>{t(`clp.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
