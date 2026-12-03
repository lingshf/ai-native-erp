// PERF-AGE (D871 AC5, D657): the full-chain fixture. Company DEFAULT (CNY) posts AP/AR invoices,
// payments and receipts, an advance applied, a credit, a reversal and a cancellation over January
// to April 2026; the 012 ledger holding its rows then gets one back-dated receipt by raw insert,
// which the domain refuses (D874 ②).
import Database from "better-sqlite3";
import { checkpoint } from "./trade-ageing-mixed.ts";
import { trader } from "./trade-ageing-trader.ts";
import { invoice, line, seedTradeTemplate } from "./trade-ledger.ts";

const day = (date: string) => ({ accountingDate: date, documentDate: date, taxDate: date });
/** Ids of the chain's receivable, which receives back-dated, and of its later receipt. */
export const chainIds = { sale: "", receipt: "" };

/** Builds the domestic ledger at the latest version at `filename`. */
export async function chainLedger(filename: string): Promise<void> {
  await seedTradeTemplate(filename);
  const d = trader(filename, "DEFAULT", 3000);
  try {
    const buy = await d.post(invoice({ ...day("2026-01-05"), lines: [line()] }));
    const sale = await d.post(
      invoice({
        ...day("2026-01-08"),
        side: "AR",
        party: "C1",
        lines: [line({ product: "CONSULT" })],
      }),
    );
    const cancelled = await d.post(invoice({ ...day("2026-01-09"), lines: [line()] }));
    await d.credit(buy, "L1", "2", "2026-01-20");
    const payment = await d.pay("AP", "V1", "CNY", buy, 3_000, "2026-02-10");
    chainIds.sale = sale;
    chainIds.receipt = await d.pay("AR", "C1", "CNY", sale, 5_000, "2026-03-10");
    const advance = await d.advance("AP", "V1", "CNY", 1_000, "2026-03-12");
    await d.apply(advance, buy, 1_000, "2026-03-20");
    await d.reverse(payment, buy, "2026-04-02");
    await d.cancel(cancelled, "2026-04-03");
  } finally {
    await d.close();
  }
  checkpoint(filename);
}

/**
 * Adds a 10.00 receipt on the chain's receivable dated 2026-02-01, before its 2026-03-10 receipt,
 * reusing that receipt's journal. The payment-source guard is dropped for the insert only.
 */
export function backDate(filename: string): void {
  const db = new Database(filename);
  try {
    const guard = db
      .prepare("SELECT sql FROM sqlite_schema WHERE name='settlements_payment_source'")
      .pluck()
      .get() as string;
    db.transaction(() => {
      db.exec("DROP TRIGGER settlements_payment_source");
      db.prepare(
        `INSERT INTO settlements SELECT company_id,'00000000-0000-4000-9000-000000003999',item_id,side,
          '2026-02-01',1000,885,115,0,receipt_key,journal_id,recorded_at FROM settlements
         WHERE settlement_id=? AND item_id=?`,
      ).run(chainIds.receipt, chainIds.sale);
      db.exec(guard);
    })();
  } finally {
    db.close();
  }
}
