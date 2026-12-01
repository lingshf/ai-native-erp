// FX-05 acceptance 11 / 12: foreign currencies with no FX-05 entry point (a settled GBP item, the
// 1,000 groups of the D778 limit) written straight to the EUR ledger of fx-trade-fixture.ts, each
// with its rate and fx_item_amounts row so the report's source check passes.
import type Database from "better-sqlite3";
import { addForeignItem } from "./fx-amounts-fixture.ts";
import { company } from "./fx-trade-fixture.ts";

const recorded = "2026-07-01T00:00:00.000Z";

/** Registers `code` (rate 1, from 07-01) and gives V1 an open AP item of `gross` in it. */
export function addRawForeignItem(db: Database.Database, code: string, gross: number): string {
  db.prepare("INSERT INTO currencies VALUES(?,?,2,1,?)").run(company, code, recorded);
  db.prepare("INSERT INTO fx_rates VALUES(?,'spot',?,'2026-07-01',1,100000000,1,'',?)").run(
    company,
    code,
    recorded,
  );
  const itemId = addForeignItem(db, { currency: code, grossMinor: gross });
  db.prepare(
    "INSERT INTO fx_item_amounts VALUES(?,?,'spot',?,'2026-07-01',1,100000000,1,?,?,0)",
  ).run(company, itemId, code, gross, gross);
  return itemId;
}

/** Codes AAA, AAB, … from position `from`; none is EUR, USD, JPY, CHF or GBP below 1,352. */
export const rawCodes = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) =>
    [676, 26, 1]
      .map((unit) => String.fromCharCode(65 + (Math.floor((from + index) / unit) % 26)))
      .join(""),
  );

/** Gives V1 one open item in each of `count` new raw currencies, in one transaction. */
export function addRawCurrencies(db: Database.Database, count: number, from = 0): void {
  db.transaction(() => {
    for (const code of rawCodes(from, count)) addRawForeignItem(db, code, 100);
  })();
}
