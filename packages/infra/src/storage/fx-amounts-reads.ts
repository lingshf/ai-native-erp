// fx design §9, §13.3 (FX-04): accounting-currency reads of foreign open items. Every fragment
// reads the side tables by primary key from one open item `o`, so reports evaluate them only for
// foreign items (behind a CASE on the company's accounting currency). FX-12: U at a cutoff is the
// item's U balance less the U entries dated after the cutoff, which the statement sums per item
// once (`fxLaterUnrealizedCte`) from a range of the entries' date-first key.
import { FxError } from "@erp/core/application/fx-errors";
import type { TradeReportScope } from "@erp/core/domain";
import type { FxRateSnapshot } from "./fx-amounts.ts";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;
const ofItem = (o: string, alias: string) =>
  `${alias}.company_id=${o}.company_id AND ${alias}.item_id=${o}.item_id`;

/** The company's accounting currency, read once per statement (one `?`: company). */
export const accountingCurrencySql = "(SELECT currency FROM ledger_companies WHERE company_id=?)";

/** H₀ of item `o`: the gross accounting amount it was booked at. */
const heldSql = (o: string) =>
  `(SELECT f.gross_acc_minor FROM fx_item_amounts f WHERE ${ofItem(o, "f")})`;
/** H consumed by settlements dated up to the cutoff (one `?`). */
const settledSql = (o: string) =>
  `coalesce((SELECT sum(x.hist_acc_minor) FROM settlements p JOIN fx_settlement_amounts x
    ON x.company_id=p.company_id AND x.settlement_id=p.settlement_id AND x.item_id=p.item_id
    WHERE ${ofItem(o, "p")} AND p.accounting_date<=?),0)`;
/** H consumed by actions dated up to the cutoff (one `?`). */
const actedSql = (o: string) =>
  `coalesce((SELECT sum(x.hist_acc_minor) FROM trade_action_items i
    JOIN trade_actions a ON a.company_id=i.company_id AND a.action_id=i.action_id
    JOIN fx_action_item_amounts x ON x.company_id=i.company_id AND x.action_id=i.action_id
      AND x.item_id=i.item_id
    WHERE ${ofItem(o, "i")} AND a.accounting_date<=?),0)`;
/**
 * The CTE `fx_unrealized_later`: per item, the U dated after the cutoff (two `?`: company and
 * cutoff, see {@link fxLaterUnrealizedValues}). A statement reading {@link fxBalanceSql} defines it.
 */
export const fxLaterUnrealizedCte = `fx_unrealized_later AS MATERIALIZED (
    SELECT item_id,sum(amount_acc_minor) amount FROM fx_unrealized_entries
    WHERE company_id=? AND effective_date>? GROUP BY item_id)`;
/** The values of the two `?` in {@link fxLaterUnrealizedCte}. */
export const fxLaterUnrealizedValues = (company: string, cutoff: string) => [company, cutoff];
/** U effective up to the cutoff: the U balance less the U dated after it. */
const unrealizedSql = (o: string) =>
  `coalesce((SELECT sum(u.amount_acc_minor) FROM fx_unrealized_balances u WHERE ${ofItem(o, "u")}),0)
    -coalesce((SELECT l.amount FROM fx_unrealized_later l WHERE l.item_id=${o}.item_id),0)`;

/**
 * Accounting-currency balance of foreign item `o` at a cutoff: H₀ − H consumed + U. `held` is H₀
 * when the caller has already read it (PERF-AGE-2), else it is read here.
 */
export const fxBalanceSql = (o: string, held = heldSql(o)) =>
  `${held}-${settledSql(o)}-${actedSql(o)}+${unrealizedSql(o)}`;
/** H₀ of foreign item `o` for {@link fxBalanceSql}'s `held`; null without its side row. */
export const fxHeldSql = heldSql;
/** The values of the two `?` in {@link fxBalanceSql}. */
export const fxBalanceValues = (cutoff: string) => [cutoff, cutoff];

const itemWhere = "FROM open_items o WHERE o.company_id=? AND o.item_id=?";
const amount = (value: unknown) => Number(value);

/** H₀ and the rate snapshot of one foreign item, or null without a side row. */
export async function fxItemHeld(
  db: Db,
  company: string,
  itemId: string,
): Promise<(FxRateSnapshot & { grossAccMinor: number }) | null> {
  const [row] = await db.query("SELECT * FROM fx_item_amounts WHERE company_id=? AND item_id=?", [
    company,
    itemId,
  ]);
  if (row === undefined) return null;
  return {
    rateType: row.rate_type as FxRateSnapshot["rateType"],
    currency: String(row.currency),
    validFrom: String(row.valid_from),
    version: amount(row.version),
    rateE8: amount(row.rate_e8),
    factor: amount(row.factor),
    grossAccMinor: amount(row.gross_acc_minor),
  };
}

/** H consumed by settlements and actions dated up to `cutoff`. */
export async function fxItemConsumed(
  db: Db,
  company: string,
  itemId: string,
  cutoff: string,
): Promise<number> {
  const [row] = await db.query(`SELECT ${settledSql("o")}+${actedSql("o")} consumed ${itemWhere}`, [
    cutoff,
    cutoff,
    company,
    itemId,
  ]);
  return amount(row?.consumed ?? 0);
}

/** The accounting-currency balance at `cutoff`, or null without a side row. */
export async function fxItemBalance(
  db: Db,
  company: string,
  itemId: string,
  cutoff: string,
): Promise<number | null> {
  const [row] = await db.query(
    `WITH ${fxLaterUnrealizedCte} SELECT ${fxBalanceSql("o")} balance ${itemWhere}`,
    [...fxLaterUnrealizedValues(company, cutoff), ...fxBalanceValues(cutoff), company, itemId],
  );
  return row?.balance === null || row === undefined ? null : amount(row.balance);
}

/**
 * FX-12: the U rows of one source (three `?`: company, source kind and source id), found through
 * the source's dates in the date-first journal key. Callers append item filters and the order.
 */
export const fxUnrealizedOfSourceSql = `SELECT e.* FROM fx_unrealized_sources s
  JOIN fx_unrealized_entries e ON e.company_id=s.company_id AND e.effective_date=s.effective_date
    AND e.source_kind=s.source_kind AND e.source_id=s.source_id
  WHERE s.company_id=? AND s.source_kind=? AND s.source_id=?`;

/** U at `cutoff` per (profit-and-loss account, dimension key) bucket, zero buckets omitted. */
export async function fxUnrealizedBuckets(
  db: Db,
  company: string,
  itemId: string,
  cutoff: string,
): Promise<{ plAccount: string; dimensionKey: string; amountAccMinor: number }[]> {
  const rows = await db.query(
    `SELECT pl_account,dimension_key,sum(amount) amount FROM (
      SELECT pl_account,dimension_key,amount_acc_minor amount FROM fx_unrealized_balances
      WHERE company_id=? AND item_id=?
      UNION ALL SELECT pl_account,dimension_key,-amount_acc_minor FROM fx_unrealized_entries
      WHERE company_id=? AND effective_date>? AND item_id=?)
    GROUP BY pl_account,dimension_key HAVING sum(amount)<>0`,
    [company, itemId, company, cutoff, itemId],
  );
  return rows.map((row: Row) => ({
    plAccount: String(row.pl_account),
    dimensionKey: String(row.dimension_key),
    amountAccMinor: amount(row.amount),
  }));
}

/** The report scope a source check covers: a party and side, or one item. */
export type FxSourceScope = TradeReportScope & { readonly itemId?: string };

/** Foreign items booked up to `cutoff` in `scope` without an fx_item_amounts row, ascending. */
export async function fxItemsMissingSource(
  db: Db,
  company: string,
  cutoff: string,
  scope: FxSourceScope,
): Promise<string[]> {
  const filters = [
    ["party_id", scope.party],
    ["side", scope.side],
    ["item_id", scope.itemId],
  ].filter((filter): filter is [string, string] => Boolean(filter[1]));
  const rows = await db.query(
    `SELECT o.item_id FROM open_items o LEFT JOIN fx_item_amounts f ON ${ofItem("o", "f")}
    WHERE o.company_id=? AND o.accounting_date<=? ${filters.map(([c]) => `AND o.${c}=?`).join(" ")}
      AND o.currency<>${accountingCurrencySql} AND f.item_id IS NULL`,
    [company, cutoff, ...filters.map(([, value]) => value), company],
  );
  // Sorted here: ordering in SQL would add a temporary B-tree to the report's index range scan.
  return rows.map((row) => String(row.item_id)).sort();
}

/** Throws FX_ITEM_SOURCE_MISSING (fx design §7.3) when a foreign item in scope lacks its H₀. */
export async function assertFxItemSources(
  db: Db,
  company: string,
  cutoff: string,
  scope: FxSourceScope,
): Promise<void> {
  const missing = await fxItemsMissingSource(db, company, cutoff, scope);
  if (missing.length > 0)
    throw new FxError("FX_ITEM_SOURCE_MISSING", {
      itemIds: missing.slice(0, 20).join(","),
      count: String(missing.length),
    });
}

/**
 * D874: the reports count foreign items without H₀ in their own pass (`fx_missing` in `rows`), so
 * the item list is read only when there are some, to throw exactly as {@link assertFxItemSources}.
 */
export async function assertFxSourcesCounted(
  db: Db,
  rows: readonly Row[],
  company: string,
  cutoff: string,
  scope: FxSourceScope,
): Promise<void> {
  if (rows.some((row) => Number(row.fx_missing) > 0))
    await assertFxItemSources(db, company, cutoff, scope);
}
