import Database from "better-sqlite3";
import type { TradeInvoiceListContext } from "@erp/core/application";
import type { createMasterDataStore } from "../../src/storage/master-data.ts";
import {
  fixtureDocumentId,
  insertInvoiceRows,
  postFixtureJournal,
} from "./trade-invoice-list-fixture.ts";
import {
  type InvoiceOpenItemRow,
  seedInvoiceOpenItems,
} from "./trade-invoice-open-items-fixture.ts";

// AI-18 (D1021) data for the tradeInvoiceList tests, in company DEFAULT (CNY, scale 2) on the fixed
// business day D = 2026-03-10. Twelve invoices cover both sides, CNY and USD, open / settled /
// cancelled, a part-settled one per side and every bucket edge: due D (not due), D−1 and D−30
// (1–30), D−31 and D−60 (31–60), D−61 and D−90 (61–90), D−91 (91+). Party and order codes are
// unique markers so the privacy test can look for them in the payload.
export const FIXED_NOW = "2026-03-10T12:00:00.000Z";
export const DAY = "2026-03-10";
export const vendor = "VI18ZXQ";
export const customer = "CI18ZXQ";
export const orderId = "POI18ZXQ";

export type Invoice = InvoiceOpenItemRow & { currency: string; gross: number; orderId?: string };
const row = (
  sequence: number,
  side: "AP" | "AR",
  party: string,
  currency: string,
  [accountingDate, dueDate]: [string, string],
  [gross, status, remaining]: [number, Invoice["status"], number],
): Invoice => ({
  sequence,
  side,
  party,
  currency,
  accountingDate,
  dueDate,
  gross,
  status,
  remaining,
});

export const invoices: readonly Invoice[] = [
  { ...row(1, "AP", vendor, "CNY", ["2026-02-08", DAY], [10000, "open", 10000]), orderId },
  row(3, "AP", vendor, "CNY", ["2026-01-09", "2026-02-08"], [20000, "open", 5000]),
  row(5, "AP", vendor, "CNY", ["2026-01-02", "2026-02-01"], [30000, "settled", 0]),
  row(7, "AP", vendor, "CNY", ["2026-01-20", "2026-02-19"], [40000, "cancelled", 0]),
  row(9, "AP", vendor, "USD", ["2026-02-07", "2026-03-09"], [7000, "open", 7000]),
  row(2, "AR", customer, "CNY", ["2026-01-08", "2026-02-07"], [15000, "open", 15000]),
  row(4, "AR", customer, "CNY", ["2025-12-09", "2026-01-08"], [25000, "open", 25000]),
  row(6, "AR", customer, "CNY", ["2025-11-09", "2025-12-09"], [35000, "open", 12345]),
  row(8, "AR", customer, "CNY", ["2026-02-20", "2026-03-22"], [45000, "settled", 0]),
  row(14, "AR", vendor, "CNY", ["2025-11-10", "2025-12-10"], [5000, "open", 5000]),
  row(10, "AR", customer, "USD", ["2025-12-10", "2026-01-09"], [12000, "open", 12000]),
  row(12, "AR", customer, "USD", ["2026-03-01", "2026-03-31"], [8000, "cancelled", 0]),
];
/** Invoice 2 is labelled AI-drafted. */
export const aiFilled = [2];

type Group = TradeInvoiceListContext["groups"][number];
type Counts = [invoice: number, ai: number, open: number, settled: number, cancelled: number];
const zero = {
  gross: "0.00",
  cancelledGross: "0.00",
  remaining: "0.00",
  notDue: "0.00",
  overdue1_30: "0.00",
  overdue31_60: "0.00",
  overdue61_90: "0.00",
  overdue91Plus: "0.00",
};
/** One expected group: counts in order, then the non-zero amounts (every other amount is 0.00). */
export const group = (
  key: `${"AP" | "AR"} ${string}`,
  [invoiceCount, aiFilledCount, openCount, settledCount, cancelledCount]: Counts,
  amounts: Partial<typeof zero>,
): Group => {
  const [side, currency] = key.split(" ") as [Group["side"], string];
  const counts = { invoiceCount, aiFilledCount, openCount, settledCount, cancelledCount };
  return { side, currency, ...counts, ...zero, ...amounts };
};

/** Registers each foreign currency for DEFAULT at scale 2. */
function registerCurrencies(db: Database.Database, codes: Iterable<string>) {
  const insert = db.prepare(
    "INSERT OR IGNORE INTO currencies VALUES('DEFAULT',?,2,1,'2026-01-01T00:00:00.000Z')",
  );
  for (const code of codes) if (code !== "CNY") insert.run(code);
}

/** Open items, foreign currencies and AI labels for rows already written by insertInvoiceRows. */
export function seedListExtras(filename: string, rows: readonly Invoice[], labelled = aiFilled) {
  seedInvoiceOpenItems(filename, rows);
  const db = new Database(filename);
  try {
    registerCurrencies(db, new Set(rows.map((invoice) => invoice.currency)));
    const label = db.prepare(
      "INSERT INTO ai_document_origins VALUES('DEFAULT','tradeInvoice',?,'2026-01-15T08:00:00.000Z')",
    );
    for (const sequence of labelled) label.run(fixtureDocumentId(sequence));
  } finally {
    db.close();
  }
}

const partiesOf = (rows: readonly Invoice[]) =>
  [vendor, customer].filter((code) => rows.some((r) => r.party === code));

/** Writes `rows` into the AI fixture's initialized DEFAULT company (journal, invoices, extras). */
export async function seedFixtureInvoices(
  fixture: { filename: string; store: ReturnType<typeof createMasterDataStore> },
  rows: readonly Invoice[] = invoices,
  labelled = aiFilled,
) {
  await postFixtureJournal(fixture.store);
  const orders = rows.flatMap((invoice) => (invoice.orderId ? [invoice.orderId] : []));
  insertInvoiceRows(fixture.filename, partiesOf(rows), rows, orders);
  seedListExtras(fixture.filename, rows, labelled);
}

/** `count` open AR invoices for the customer, one per code in `currencies` round-robin. */
export const arInvoices = (count: number, currencies: readonly string[]): Invoice[] =>
  Array.from({ length: count }, (_invoice, at) =>
    row(
      at + 1,
      "AR",
      customer,
      currencies[at % currencies.length] ?? "CNY",
      ["2026-02-01", "2026-03-03"],
      [1000, "open", 1000],
    ),
  );
