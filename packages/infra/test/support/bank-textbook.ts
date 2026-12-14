// FG26-C 夹具时间与 ID: the task book's §7 worked example on cash account 1000 (the book's 1002).
// Every id comes from one counter and the clock stands at `matchToday`, so two runs write the same
// ledger. Vouchers B1–B10 are manual journals; their memo carries the book's reference.
import {
  BankStatementService,
  type BankStatementStore,
  JournalService,
  type MasterDataStore,
} from "@erp/core/application";
import { closingApi } from "./bank-closing-api.ts";
import { matchApi } from "./bank-match-api.ts";
import { bankVouchers, matchToday, matchTools } from "./bank-match-seed.ts";
import {
  type BankSeedOptions,
  bankCsv,
  idCounter,
  seedBankStatements,
  sha256Hex,
} from "./bank-statement-seed.ts";
import { type Call, overServices } from "./fx-worker-api.ts";

export const textbookStatements = {
  march: {
    number: "2026-03",
    startDate: "2026-03-01",
    endDate: "2026-03-31",
    opening: "50000.00",
    closing: "58027.34",
    csv: bankCsv(
      "2026-03-03,12000.00,,Customer receipt,BR-01",
      "2026-03-05,-3500.00,,Supplier payment,BR-02",
      "2026-03-11,-800.00,INV-0311,Supplier invoice,BR-03",
      "2026-03-12,-800.00,,Supplier invoice,BR-04",
      "2026-03-20,-450.00,,Office rent,BR-05",
      "2026-03-31,-35.00,BANK FEE,Bank fee,BR-06",
      "2026-03-31,12.34,INTEREST,Interest,BR-07",
      "2026-03-28,1000.00,,Customer receipt,BR-08",
      "2026-03-31,600.00,,Customer receipt,BR-09",
    ),
  },
  april: {
    number: "2026-04",
    startDate: "2026-04-01",
    endDate: "2026-04-30",
    opening: "58027.34",
    closing: "58377.34",
    csv: bankCsv(
      "2026-04-01,2000.00,,Customer receipt,BR-10",
      "2026-04-08,-1200.00,,Supplier payment,BR-11",
      "2026-04-09,-450.00,,Office rent,BR-12",
    ),
  },
} as const;

/** [voucher, date, signed amount in minor units, memo] as the book's voucher table lists them. */
const voucherTable = [
  ["B1", "2026-03-02", 1_200_000, "p-r1"],
  ["B2", "2026-03-05", -350_000, "p-p1"],
  ["B3", "2026-03-10", -80_000, "INV-0310"],
  ["B4", "2026-03-10", -80_000, "INV-0311"],
  ["B5", "2026-03-30", 200_000, "p-r2"],
  ["B6", "2026-03-31", -120_000, "p-p2"],
  ["B7", "2026-03-19", -45_000, "rent-03"],
  ["B8", "2026-03-21", -45_000, "rent-04"],
  ["B9", "2026-03-27", 99_999, "p-r3"],
  ["B10", "2026-04-02", 60_000, "p-r4"],
] as const;
export type TextbookVoucher = (typeof voucherTable)[number][0];

/**
 * The book's ledger and both statements: 50,000.00 brought forward on 01-15, B1–B10, then March
 * and April imported (or `statements` in their place). `overBank` runs requests against a bank
 * worker over the same store.
 */
export async function seedTextbook(
  store: MasterDataStore & BankStatementStore,
  statements: BankSeedOptions["statements"] = [textbookStatements.march, textbookStatements.april],
) {
  const nextId = idCounter();
  const vouchers = bankVouchers(store, nextId);
  await vouchers.voucher("2026-01-15", 5_000_000, "brought forward");
  const entries = {} as Record<TextbookVoucher, string>;
  for (const [name, date, minor, memo] of voucherTable)
    entries[name] = await vouchers.voucher(date, minor, memo);
  const seeded = await seedBankStatements(store, { today: matchToday, nextId, statements });
  const [march, april] = seeded.statementIds as [string, string];
  const tools = matchTools(nextId);
  const bankStatement = new BankStatementService(
    store,
    tools,
    sha256Hex,
    new JournalService(store, tools),
  );
  const overBank = (requests: (call: Call) => Promise<void>) =>
    overServices({ bankStatement }, requests);
  return { march, april, entries, vouchers, nextId, overBank };
}
export type Textbook = Awaited<ReturnType<typeof seedTextbook>>;

/** The book's L6 fee and L7 interest adjustments. */
export const fee = { lineNo: 6, kind: "fee", counterAccount: "5000" } as const;
export const interest = { lineNo: 7, kind: "interest", counterAccount: "4000" } as const;

/** The book's March results except L6's fee: four automatic matches, L5 → B7, L7, and L8's correction, returned. */
export async function matchMarchButFee(book: Textbook, call: Call) {
  const bank = matchApi(call);
  const closing = closingApi(call, book.nextId);
  await bank.ok(bank.autoMatch(book.march));
  await bank.ok(bank.match(book.march, 5, book.entries.B7), 201);
  await closing.adjusted(book.march, interest);
  const voucher = { entryId: book.entries.B9, journalLineNo: 1 };
  return closing.adjusted(book.march, {
    lineNo: 8,
    kind: "correction",
    counterAccount: "4000",
    voucher,
  });
}
/** Every March line matched as the book does it; returns L6's fee and L8's correction. */
export async function matchMarch(book: Textbook, call: Call) {
  const correction = await matchMarchButFee(book, call);
  return { fee: await closingApi(call, book.nextId).adjusted(book.march, fee), correction };
}
/** April: L1 → B5 automatically, L2 → B6 and L3 → B8 by hand across the cut-off. */
export async function matchApril(book: Textbook, call: Call) {
  const bank = matchApi(call);
  await bank.ok(bank.autoMatch(book.april));
  await bank.ok(bank.match(book.april, 2, book.entries.B6, true), 201);
  await bank.ok(bank.match(book.april, 3, book.entries.B8, true), 201);
}
