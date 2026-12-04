// FX-14 acceptance 8 (D657): receipts as the base build stored them — every `realizedEffect` stripped
// from the stored payment and action JSON — and a whole-file hash proving a read or replay wrote nothing.
import { createHash } from "node:crypto";
import type { TradeFxItemShare } from "@erp/core/domain";
import { withoutTrigger, withRaw } from "./fx-amounts-fixture.ts";

type Body = { fx?: { items?: readonly TradeFxItemShare[] } };
const strip = (body: Body) => {
  for (const row of body.fx?.items ?? [])
    delete (row as { realizedEffect?: unknown }).realizedEffect;
};

/** Removes `realizedEffect` from every stored payment and action receipt, as the base build wrote them. */
export async function storeAsBase(filename: string) {
  await withRaw(filename, (db) => {
    const payments = db.prepare("SELECT payment_id id, receipt FROM trade_payments").all() as {
      id: string;
      receipt: string;
    }[];
    withoutTrigger(db, "trade_payments_no_update", () => {
      for (const { id, receipt } of payments) {
        const body = JSON.parse(receipt) as Body;
        strip(body);
        db.prepare("UPDATE trade_payments SET receipt=? WHERE payment_id=?").run(
          JSON.stringify(body),
          id,
        );
      }
    });
    const actions = db.prepare("SELECT sequence, record FROM trade_actions").all() as {
      sequence: number;
      record: string;
    }[];
    withoutTrigger(db, "trade_actions_no_update", () => {
      for (const { sequence, record } of actions) {
        const body = JSON.parse(record) as { receipt: Body };
        strip(body.receipt);
        db.prepare("UPDATE trade_actions SET record=? WHERE sequence=?").run(
          JSON.stringify(body),
          sequence,
        );
      }
    });
  });
}

/**
 * A hash of every row of every table: journals, open items, share rows and receipt JSON alike. Only
 * `write_seq` is left out: it counts write transactions, and a replay runs in one as before FX-14.
 */
export const tableHash = (filename: string) =>
  withRaw(filename, (db) => {
    const hash = createHash("sha256");
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'write_seq' ORDER BY name",
      )
      .all() as { name: string }[];
    for (const { name } of tables)
      hash.update(name).update(JSON.stringify(db.prepare(`SELECT * FROM "${name}"`).all()));
    return hash.digest("hex");
  });
