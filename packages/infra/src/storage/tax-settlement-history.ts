// TAX-03 review (tax design §4 R5, R8, §9): bounded reads of the event history and tax code accounts.
import type { TaxEventView, TaxStoredEvent } from "@erp/core/application";
import { storedEvent } from "./tax-settlement-reads.ts";
import { optional } from "./trade-document-rows.ts";
import type { Connection } from "./types.ts";

type Reader = Pick<Connection, "query">;

/** Events before `beforeSequence` (all when null), newest first, with the cancel of each. */
export async function taxEventsPage(
  db: Reader,
  company: string,
  beforeSequence: number | null,
  limit: number,
): Promise<TaxEventView[]> {
  const rows = await db.query(
    `SELECT e.*,c.event_id AS cancelled_by FROM tax_position_events e
      LEFT JOIN tax_position_events c ON c.company_id=e.company_id AND c.cancels=e.event_id
      WHERE e.company_id=? AND e.sequence<? ORDER BY e.sequence DESC LIMIT ?`,
    [company, beforeSequence ?? Number.MAX_SAFE_INTEGER, limit],
  );
  return rows.map((row) => ({ ...storedEvent(row), cancelledBy: optional(row.cancelled_by) }));
}

export async function taxEvent(
  db: Reader,
  company: string,
  eventId: string,
): Promise<TaxStoredEvent | null> {
  const [row] = await db.query(
    "SELECT * FROM tax_position_events WHERE company_id=? AND event_id=?",
    [company, eventId],
  );
  return row ? storedEvent(row) : null;
}

/** R5: whether any current or historical tax code version used `account` as input or output. */
export async function taxCodeAccountUsed(
  db: Reader,
  company: string,
  account: string,
): Promise<boolean> {
  const rows = await db.query(
    `SELECT 1 FROM trade_tax_codes WHERE company_id=? AND (input_account=? OR output_account=?)
      UNION ALL SELECT 1 FROM trade_config_history WHERE company_id=? AND kind='taxCode'
        AND (json_extract(snapshot,'$.data.inputAccount')=? OR json_extract(snapshot,'$.data.outputAccount')=?)
      LIMIT 1`,
    [company, account, account, company, account, account],
  );
  return rows.length > 0;
}
