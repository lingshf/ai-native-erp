// FX-04 test support: foreign-currency (USD) parent rows cloned from the §13.6 posted ledger, so
// the fx side tables can be exercised before FX-05/06 write real foreign documents. Clones keep
// every foreign key satisfied; only payment-source checks of settlements are bypassed.
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import type { FxRateSnapshot } from "../../src/storage/fx-amounts.ts";
import type { Connection } from "../../src/storage/types.ts";

type Raw = Database.Database;
type Values = Record<string, unknown>;

/** The USD spot rate every fixture snapshot refers to: 1 USD = 7 CNY. */
export const usdRate: FxRateSnapshot = {
  rateType: "spot",
  currency: "USD",
  validFrom: "2026-07-01",
  version: 1,
  rateE8: 700_000_000,
  factor: 1,
};

export async function withRaw<T>(filename: string, write: (db: Raw) => T | Promise<T>): Promise<T> {
  const db = new Database(filename);
  try {
    db.pragma("busy_timeout = 5000");
    return await write(db);
  } finally {
    db.close();
  }
}

/** A storage connection over a raw handle, for the fx-amounts write and read functions. */
export const rawConnection = (db: Raw): Pick<Connection, "query"> => ({
  async query(sql, values = []) {
    const statement = db.prepare(sql);
    if (statement.reader) return statement.all(...values) as Values[];
    statement.run(...values);
    return [];
  },
});

export function addUsdRate(db: Raw): void {
  db.prepare("INSERT INTO currencies VALUES('DEFAULT','USD',2,1,'2026-07-01T00:00:00.000Z')").run();
  db.prepare(
    "INSERT INTO fx_rates(company_id,rate_type,currency,valid_from,version,rate_e8,factor,note,recorded_at) VALUES('DEFAULT',?,?,?,?,?,?,'','2026-07-01T00:00:00.000Z')",
  ).run(
    usdRate.rateType,
    usdRate.currency,
    usdRate.validFrom,
    usdRate.version,
    usdRate.rateE8,
    usdRate.factor,
  );
}

/** Inserts a copy of the first `table` row matching `where`, with `overrides` applied. */
function cloneRow(db: Raw, table: string, where: Values, overrides: Values): Values {
  const filter = Object.keys(where).map((column) => `${column}=?`);
  const row = db
    .prepare(`SELECT * FROM ${table} WHERE ${filter.join(" AND ")} LIMIT 1`)
    .get(...Object.values(where)) as Values | undefined;
  if (row === undefined) throw new Error(`no ${table} row to clone`);
  const next = { ...row, ...overrides };
  const columns = Object.keys(next);
  db.prepare(
    `INSERT INTO ${table}(${columns.join(",")}) VALUES(${columns.map(() => "?").join(",")})`,
  ).run(...Object.values(next));
  return row;
}

/** Runs `write` with one trigger dropped, then restores it exactly. */
export function withoutTrigger<T>(db: Raw, trigger: string, write: () => T): T {
  const sql = db
    .prepare("SELECT sql FROM sqlite_schema WHERE type='trigger' AND name=?")
    .pluck()
    .get(trigger) as string;
  db.exec(`DROP TRIGGER ${trigger}`);
  try {
    return write();
  } finally {
    db.exec(sql);
  }
}

export interface ForeignItem {
  readonly party?: string;
  readonly kind?: "invoice" | "advance";
  readonly date?: string;
  readonly grossMinor?: number;
  readonly currency?: string;
}

/** An AP open item of `party` (default V1) in `currency` (default USD), cloned from the posted purchase invoice. */
export function addForeignItem(db: Raw, item: ForeignItem = {}): string {
  const itemId = randomUUID();
  const date = item.date ?? "2026-07-01";
  const gross = item.grossMinor ?? 12_857;
  const template = { company_id: "DEFAULT", side: "AP", party_id: "V1", status: "open" };
  const source = db
    .prepare(
      "SELECT item_id FROM open_items WHERE company_id=? AND side=? AND party_id=? AND status=?",
    )
    .pluck()
    .get(...Object.values(template));
  cloneRow(
    db,
    "trade_item_sources",
    { company_id: "DEFAULT", item_id: source },
    {
      item_id: itemId,
      kind: item.kind ?? "invoice",
      external_no: `FX-${itemId}`,
      original_id: null,
    },
  );
  cloneRow(db, "open_items", template, {
    item_id: itemId,
    party_id: item.party ?? "V1",
    currency: item.currency ?? "USD",
    accounting_date: date,
    document_date: date,
    due_date: date,
    discount_date: date,
    gross_minor: gross,
    net_minor: gross,
    tax_minor: 0,
    remaining_gross_minor: gross,
    remaining_net_minor: gross,
    remaining_tax_minor: 0,
    revision: 1,
  });
  cloneRow(
    db,
    "trade_invoice_terms",
    { company_id: "DEFAULT", item_id: source },
    { item_id: itemId },
  );
  db.prepare("INSERT INTO trade_control_segments VALUES('DEFAULT',?,'{}',?,?)").run(
    itemId,
    gross,
    gross,
  );
  return itemId;
}

/** A settlement of `itemId` on `date`, cloned from the posted receipt. */
export function addSettlement(db: Raw, itemId: string, date: string, appliedMinor: number) {
  const settlementId = randomUUID();
  withoutTrigger(db, "settlements_payment_source", () =>
    cloneRow(
      db,
      "settlements",
      { company_id: "DEFAULT" },
      {
        settlement_id: settlementId,
        item_id: itemId,
        side: "AP",
        accounting_date: date,
        applied_gross_minor: appliedMinor,
        applied_net_minor: appliedMinor,
        applied_tax_minor: 0,
        discount_minor: 0,
        receipt_key: randomUUID(),
      },
    ),
  );
  return settlementId;
}

/** An action on `itemId` dated `date` with its own receipt, cloned from the posted application. */
export function addAction(db: Raw, itemId: string, date: string): string {
  const actionId = randomUUID();
  const receiptKey = randomUUID();
  const action = db
    .prepare("SELECT receipt_key FROM trade_actions WHERE company_id='DEFAULT' AND kind='apply'")
    .pluck()
    .get();
  cloneRow(
    db,
    "receipts",
    { company_id: "DEFAULT", idempotency_key: action },
    { receipt_key: receiptKey, idempotency_key: receiptKey, source_ref: `FX-${actionId}` },
  );
  cloneRow(
    db,
    "trade_actions",
    { company_id: "DEFAULT", kind: "apply" },
    {
      sequence: null,
      action_id: actionId,
      receipt_key: receiptKey,
      accounting_date: date,
      record: "{}",
    },
  );
  db.prepare("INSERT INTO trade_action_items VALUES('DEFAULT',?,?)").run(actionId, itemId);
  return actionId;
}

/** A USD copy of the posted purchase invoice with its lines; returns its id and first line. */
export function addForeignDocument(db: Raw): { documentId: string; lineId: string } {
  const documentId = randomUUID();
  const template = db
    .prepare("SELECT document_id FROM trade_documents WHERE company_id='DEFAULT' AND side='AP'")
    .pluck()
    .get();
  cloneRow(
    db,
    "trade_documents",
    { document_id: template },
    {
      sequence: null,
      document_id: documentId,
      external_no: `FX-${documentId}`,
      external_no_normalized: `FX-${documentId}`,
      currency: "USD",
      receipt_key: randomUUID(),
    },
  );
  const lines = db
    .prepare(
      "SELECT line_id FROM trade_document_lines WHERE company_id='DEFAULT' AND document_id=?",
    )
    .pluck()
    .all(template) as string[];
  for (const lineId of lines)
    cloneRow(
      db,
      "trade_document_lines",
      { document_id: template, line_id: lineId },
      {
        document_id: documentId,
      },
    );
  return { documentId, lineId: lines[0] as string };
}
