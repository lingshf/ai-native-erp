// PERF-AGE (D871 AC3): open_item_month_balances recomputed in TypeScript straight from the source
// tables, independent of the migration's backfill SQL and of the triggers, for row-by-row checks.
import type Database from "better-sqlite3";

export interface MonthBalanceRow {
  company_id: string;
  item_id: string;
  month: string;
  reduced_gross_minor: number;
  reduced_net_minor: number;
  reduced_tax_minor: number;
  event_count: number;
}
interface Event {
  company: string;
  item: string;
  date: string;
  gross: number;
  net: number;
  tax: number;
  counted: number;
}
type Amounts = { remainingGross: number; remainingNet: number; remainingTax: number };
type Change = { before: (Amounts & { itemId: string }) | null; after: Amounts };

export function cachedMonthBalances(raw: Database.Database): MonthBalanceRow[] {
  return raw
    .prepare("SELECT * FROM open_item_month_balances ORDER BY company_id,item_id,month")
    .all() as MonthBalanceRow[];
}

function actionEvents(raw: Database.Database): Event[] {
  const links = raw
    .prepare(`SELECT i.company_id,i.item_id,a.accounting_date,a.record FROM trade_action_items i
      JOIN trade_actions a ON a.company_id=i.company_id AND a.action_id=i.action_id`)
    .all() as { company_id: string; item_id: string; accounting_date: string; record: string }[];
  return links.flatMap((link) => {
    const changes = Object.values(
      (JSON.parse(link.record) as { receipt: { changes?: Record<string, Change> } }).receipt
        .changes ?? {},
    );
    return changes
      .filter((change) => change.before?.itemId === link.item_id)
      .map((change) => {
        const before = change.before as Amounts;
        return {
          company: link.company_id,
          item: link.item_id,
          date: link.accounting_date,
          gross: before.remainingGross - change.after.remainingGross,
          net: before.remainingNet - change.after.remainingNet,
          tax: before.remainingTax - change.after.remainingTax,
          counted: 1,
        };
      });
  });
}

function sourceEvents(raw: Database.Database): Event[] {
  const settled = raw
    .prepare(`SELECT company_id company,item_id item,accounting_date date,applied_gross_minor gross,
      applied_net_minor net,applied_tax_minor tax,1 counted FROM settlements`)
    .all() as Event[];
  const openings = raw
    .prepare(`SELECT company_id company,item_id item,accounting_date date,0 gross,0 net,0 tax,
      0 counted FROM open_items`)
    .all() as Event[];
  return [...openings, ...settled, ...actionEvents(raw)];
}

/** One row per item and month with an opening or an event, reductions accumulated in month order. */
export function recomputedMonthBalances(raw: Database.Database): MonthBalanceRow[] {
  const months = new Map<string, MonthBalanceRow>();
  for (const event of sourceEvents(raw)) {
    const month = event.date.slice(0, 7);
    const key = `${event.company}\u0000${event.item}\u0000${month}`;
    const row = months.get(key) ?? {
      company_id: event.company,
      item_id: event.item,
      month,
      reduced_gross_minor: 0,
      reduced_net_minor: 0,
      reduced_tax_minor: 0,
      event_count: 0,
    };
    row.reduced_gross_minor += event.gross;
    row.reduced_net_minor += event.net;
    row.reduced_tax_minor += event.tax;
    row.event_count += event.counted;
    months.set(key, row);
  }
  const sorted = [...months.values()].sort((a, b) =>
    `${a.company_id}\u0000${a.item_id}\u0000${a.month}` <
    `${b.company_id}\u0000${b.item_id}\u0000${b.month}`
      ? -1
      : 1,
  );
  let previous: MonthBalanceRow | undefined;
  return sorted.map((row) => {
    const carried =
      previous?.company_id === row.company_id && previous.item_id === row.item_id ? previous : null;
    const total = {
      ...row,
      reduced_gross_minor: row.reduced_gross_minor + (carried?.reduced_gross_minor ?? 0),
      reduced_net_minor: row.reduced_net_minor + (carried?.reduced_net_minor ?? 0),
      reduced_tax_minor: row.reduced_tax_minor + (carried?.reduced_tax_minor ?? 0),
      event_count: row.event_count + (carried?.event_count ?? 0),
    };
    previous = total;
    return total;
  });
}
