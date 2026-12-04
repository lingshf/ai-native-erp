import type { TradeReportScope } from "@erp/core/domain";
import {
  accountingCurrencySql,
  fxBalanceSql,
  fxBalanceValues,
  fxLaterUnrealizedCte,
  fxLaterUnrealizedValues,
} from "./fx-amounts-reads.ts";

const openCutoff = "9999-12-31";
const amounts = ["gross", "net", "tax"] as const;
type Amount = (typeof amounts)[number];
type Fragment = { sql: string; values: readonly string[] };

function isMonthEnd(cutoff: string) {
  if (cutoff === openCutoff) return true;
  const next = new Date(`${cutoff}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.getUTCDate() === 1;
}

/**
 * PERF-AGE (D871, D874): what an item's settlements and action changes have reduced it by up to the
 * cutoff. Reports cut off at a month end or 9999-12-31 (tradeReportDates), answered by the item's
 * last open_item_month_balances row up to that month. Any other date takes the last row before its
 * month plus that month's events up to the date, summed live like the original query. Aggregates
 * read the one cached column they need by a single primary-key seek; the detail page joins the row.
 */
function reductionsAt(cutoff: string, detail: boolean) {
  const monthEnd = isMonthEnd(cutoff);
  const month = cutoff.slice(0, 7);
  const range = monthEnd ? [] : [`${month}-01`, cutoff];
  const live = (sign: "+" | "-", settled: string, changed: string) =>
    monthEnd
      ? ""
      : `${sign}coalesce((SELECT ${settled} FROM settlements p WHERE p.company_id=o.company_id
          AND p.item_id=o.item_id AND p.accounting_date BETWEEN ? AND ?),0)
        ${sign}coalesce((SELECT ${changed} FROM open_item_action_changes c
          WHERE c.company_id=o.company_id AND c.item_id=o.item_id
          AND c.accounting_date BETWEEN ? AND ?),0)`;
  const liveValues = [...range, ...range];
  const latest = `FROM open_item_month_balances b WHERE b.company_id=o.company_id
    AND b.item_id=o.item_id AND b.month${monthEnd ? "<=" : "<"}? ORDER BY b.month DESC LIMIT 1`;
  const cached = (column: string): Fragment =>
    detail
      ? { sql: `m.${column}`, values: [] }
      : { sql: `(SELECT b.${column} ${latest})`, values: [month] };
  const reduced = (
    base: string,
    column: string,
    sign: "+" | "-",
    settled: string,
    changed: string,
  ) => {
    const value = cached(column);
    return {
      sql: `${base}${sign}coalesce(${value.sql},0)${live(sign, settled, changed)}`,
      values: [...value.values, ...liveValues],
    };
  };
  const balance = (amount: Amount): Fragment =>
    reduced(
      `o.${amount}_minor`,
      `reduced_${amount}_minor`,
      "-",
      `sum(p.applied_${amount}_minor)`,
      `sum(c.${amount})`,
    );
  const revision = reduced("1", "event_count", "+", "count(*)", "count(*)");
  const join: Fragment = detail
    ? {
        sql: `LEFT JOIN open_item_month_balances m ON m.company_id=o.company_id
      AND m.item_id=o.item_id AND m.month=(SELECT b.month ${latest})`,
        values: [month],
      }
    : { sql: "", values: [] };
  return { balance, revision, join };
}

/**
 * D874: 1 for a foreign item without its H₀ (fx_item_amounts) row, else 0, counted in the
 * aggregate's own pass so FX_ITEM_SOURCE_MISSING needs no separate scan (one `?`: the company).
 */
const fxMissing = `o.currency<>${accountingCurrencySql} AND NOT EXISTS(SELECT 1 FROM fx_item_amounts f
    WHERE f.company_id=o.company_id AND f.item_id=o.item_id) fx_missing`;

// fx design §9 (FX-04): the accounting-currency balance of reconciliation, which the ageing rows and
// totals reuse (D828). CASE evaluates just the matching branch, so accounting-currency items never
// read the fx side tables. Its values: the company, then fxBalanceValues.
const accountingBalance = `CASE WHEN t.currency=${accountingCurrencySql} THEN t.balance_gross
  ELSE ${fxBalanceSql("t")} END balance_acc`;
const bucket = `CASE WHEN kind<>'invoice' THEN NULL WHEN days<=0 THEN 'notDue'
  WHEN days<=30 THEN 'overdue1_30' WHEN days<=60 THEN 'overdue31_60'
  WHEN days<=90 THEN 'overdue61_90' ELSE 'overdue91Plus' END bucket`;
const days = "CAST(julianday(?)-julianday(o.due_date) AS INTEGER) days";

function projection(
  company: string,
  scope: TradeReportScope,
  cutoff: string,
  ageingDate: string,
  shape: { detail: boolean; totals?: boolean; where?: string; whereValues?: readonly string[] },
) {
  const { balance, revision, join } = reductionsAt(cutoff, shape.detail);
  const scoped = `WHERE o.company_id=? AND o.accounting_date<=?
      ${scope.party ? "AND o.party_id=?" : ""} ${scope.side ? "AND o.side=?" : ""} ${shape.where ?? ""}`;
  const fromValues = [
    ...join.values,
    company,
    cutoff,
    ...(scope.party ? [scope.party] : []),
    ...(scope.side ? [scope.side] : []),
    ...(shape.whereValues ?? []),
  ];
  const fx = [company, ...fxBalanceValues(cutoff)];
  const later = fxLaterUnrealizedValues(company, cutoff);
  const gross = balance("gross");
  // Aggregates omit the source-journal join: enforced foreign keys guarantee it always matches.
  // ageingTotalsSql reads balance_gross three times; for it (`totals`) OFFSET 0 stops SQLite
  // flattening the inner select, which would repeat the cache seek for each use (D874).
  const once = shape.totals ? "LIMIT -1 OFFSET 0" : "";
  if (!shape.detail)
    return {
      sql: `WITH ${fxLaterUnrealizedCte}, aged AS (SELECT *,${accountingBalance} FROM (
      SELECT company_id,item_id,currency,side,control_account,kind,balance_gross,${bucket},days,
        fx_missing
      FROM (SELECT o.company_id,o.item_id,o.currency,o.side,o.control_account,s.kind,
          ${gross.sql} balance_gross,${days},${fxMissing}
        FROM open_items o JOIN trade_item_sources s USING(company_id,item_id) ${scoped} ${once})
    ) t)`,
      values: [...later, ...fx, ...gross.values, ageingDate, company, ...fromValues],
    };
  const [net, tax] = [balance("net"), balance("tax")];
  return {
    sql: `WITH ${fxLaterUnrealizedCte}, balances AS (
      SELECT o.*,s.kind,s.external_no,s.journal_id,j.source_ref,${gross.sql} balance_gross,
        ${net.sql} balance_net,${tax.sql} balance_tax,${revision.sql} historical_revision,${days}
      FROM open_items o CROSS JOIN trade_item_sources s USING(company_id,item_id)
        JOIN journal_entries j ON j.company_id=s.company_id AND j.id=s.journal_id ${join.sql} ${scoped}
    ), aged AS (SELECT *,${bucket},${accountingBalance} FROM balances t)`,
    values: [
      ...later,
      ...gross.values,
      ...net.values,
      ...tax.values,
      ...revision.values,
      ageingDate,
      ...fromValues,
      ...fx,
    ],
  };
}

export { projection };
