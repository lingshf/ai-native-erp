// Fictional inputs for `bench-migration-rehearsal.mjs` (D417: fictional ledgers only).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { legacyFixture, openingItemsFile } from "../packages/infra/test/support/legacy-fixture.mjs";
import { writeMillionLineSnapshot } from "../packages/infra/test/support/legacy-million-fixture.mjs";

export const OPENING_ITEMS = 100_000;
// With trade advances every AP/AR control account needs a detail or empty declaration.
const TRADE_CONTROL_ACCOUNTS = ["1300", "1400", "2100", "2300"];
const OPENING_JOURNAL = "FICT-BENCH-OPENING";

/** One fictional F journal (Dr 1300 / Cr 4000) that the opening items explain cent by cent. */
async function addOpeningJournal(enterprise, amountMinor) {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(enterprise);
  const date = "2026-01-15";
  const lineData = (account, debit, credit) =>
    JSON.stringify({
      account,
      debit,
      credit,
      transactionDebit: debit,
      transactionCredit: credit,
      accountingCurrency: "EUR",
      currency: "EUR",
      reportingCurrency: "EUR",
      reportingDebit: debit,
      reportingCredit: credit,
      rateRefs: { accounting: null, reporting: null },
      dimensions: {},
      dimensionOrigins: {},
      metadata: {},
    });
  try {
    db.prepare("INSERT INTO source_events VALUES('F',?,'journal',?,'{}')").run(
      OPENING_JOURNAL,
      date,
    );
    const journal = db
      .prepare(`INSERT INTO journals(company,reference,accounting_date,document_date,tax_date,kind,operation,memo,details)
        VALUES('F',?,?,?,?,'normal','journal','Fictional bench opening','{}')`)
      .run(OPENING_JOURNAL, date, date, date).lastInsertRowid;
    const line = db.prepare(
      "INSERT INTO lines(company,journal_id,line_no,account,debit,credit,data) VALUES('F',?,?,?,?,?,?)",
    );
    line.run(journal, 1, "1300", amountMinor, 0, lineData("1300", amountMinor, 0));
    line.run(journal, 2, "4000", 0, amountMinor, lineData("4000", 0, amountMinor));
  } finally {
    db.close();
  }
}

/** Fictional 1M GL lines plus 100k one-cent AR invoices that explain the F/1300 balance. */
export async function prepareFixture({ snapshot, openingItems }, cleanups) {
  const fixture = legacyFixture(
    { onTestFinished: (fn) => cleanups.push(fn) },
    { tradeAdvances: true },
  );
  await addOpeningJournal(fixture.enterprise, OPENING_ITEMS);
  mkdirSync(snapshot);
  const { manifest } = writeMillionLineSnapshot(snapshot, {
    executable: true,
    enterpriseSource: fixture.enterprise,
  });
  writeFileSync(join(snapshot, "manifest.json"), JSON.stringify(manifest));
  const items = Array.from({ length: OPENING_ITEMS }, () => 1);
  const file = openingItemsFile({ accounts: TRADE_CONTROL_ACCOUNTS, items: { 1300: items } });
  writeFileSync(openingItems, file.bytes);
}
