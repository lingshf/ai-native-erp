// TAX-05 (tax design §8, D722): the trade capacity fixture plus a fictional settlement setup and
// TRADE tax details of three tax periods, written straight into the ledger with fixed ids and times.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import Database from "better-sqlite3";
import { JournalService, MasterDataService, TaxSettlementService } from "@erp/core/application";
import { journalTools } from "../src/storage/journals.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { unsettledDetailsSql } from "../src/storage/tax-settlement-reads.ts";
import { generateTradeFixture, siteCode } from "./trade-fixture.ts";

export const COMPANY = "DEFAULT";
export const SETTLEMENT_ACCOUNT = "2170";
/** The fixture's cash account (generate-ledger.ts posts its cash lines to it). */
export const PAYMENT_ACCOUNT = "1000";
const INPUT_ACCOUNT = "2150";
const OUTPUT_ACCOUNT = "2160";
const BALANCING_ACCOUNT = "1300";
const DETAILS_PER_ENTRY = 10;
const RECORDED_AT = "2026-01-01T00:00:00.000Z";

/** One tax period of seeded details: details spread evenly over `groups` dimension groups. */
export interface TaxPeriodLoad {
  readonly taxPeriod: string;
  /** The last day of the tax period: the earliest accounting date a statement may use. */
  readonly endDay: string;
  readonly details: number;
  readonly groups: number;
  /** Groups below this index are output tax (credits); the rest are input tax (debits). */
  readonly outputGroups: number;
  readonly outputMinor: number;
  readonly inputMinor: number;
}
const period = (taxPeriod: string, endDay: string, details: number, groups: number) => ({
  taxPeriod,
  endDay: `${taxPeriod}-${endDay}`,
  details,
  groups,
  outputGroups: groups * 0.8,
});
export const taxLoad = Object.freeze({
  A: { ...period("2026-08", "31", 1_000, 100), outputMinor: 1_500, inputMinor: 1_000 },
  B: { ...period("2026-09", "30", 10_000, 100), outputMinor: 1_500, inputMinor: 1_000 },
  /** T6 baseline: 80 × 15,000 output − 20 × 10,000 input = 1,000,000 payable. */
  C: { ...period("2026-10", "31", 100, 10), outputMinor: 15_000, inputMinor: 10_000 },
} satisfies Record<string, TaxPeriodLoad>);
export const BASELINE_PAYABLE_MINOR = 1_000_000;

/** Fixed ids of length 36, as journal entry ids must be. */
const benchId = (n: number) => `bench-tax-${String(n).padStart(26, "0")}`;

/** Detail `d` of a period: its group, account and signed net (debit positive). */
function detail(load: TaxPeriodLoad, d: number) {
  const group = d % load.groups;
  const output = group < load.outputGroups;
  return {
    account: output ? OUTPUT_ACCOUNT : INPUT_ACCOUNT,
    dimensions: JSON.stringify({ DEPT: "A", COST: "A", SITE: siteCode(group) }),
    net: output ? -load.outputMinor : load.inputMinor,
  };
}

/** The settlement account and the settings, saved through the production services. */
async function saveSettlementSetup(filename: string) {
  const store = createMasterDataStore({ filename });
  const now = () => RECORDED_AT;
  try {
    await new MasterDataService(store, now).saveAccount(
      COMPANY,
      {
        code: SETTLEMENT_ACCOUNT,
        name: "Synthetic tax settlement",
        category: "LIABILITY",
        reportGroup: "taxLiabilities",
        purpose: "control",
        controlModule: "TAX",
        normalSide: "CREDIT",
        contraOf: null,
        manualAllowed: false,
        active: true,
      },
      0,
    );
    const tools = { ...journalTools, now };
    const tax = new TaxSettlementService(store, new JournalService(store, tools), tools);
    await tax.saveSettings({
      company: COMPANY,
      settlementAccount: SETTLEMENT_ACCOUNT,
      paymentAccount: PAYMENT_ACCOUNT,
    });
  } finally {
    await store.close();
  }
}

const evidence = JSON.stringify({
  dimensionOrigins: {},
  role: "business",
  suspense: null,
  balancing: null,
  historical: null,
  group: null,
});

/** Prepared statements writing one sealed TRADE journal with its receipt and audit row. */
function journalWriter(db: Database.Database) {
  const receipt = db.prepare(`INSERT INTO receipts(tenant_id,book_id,company_id,operation,
    receipt_key,principal,fingerprint,result,version,idempotency_key,source_ref)
    VALUES('LOCAL','LOCAL',?,'journal.confirm',?,'LOCAL',?,?,1,?,?)`);
  const entry = db.prepare(`INSERT INTO journal_entries(company_id,id,receipt_key,source_ref,
    accounting_date,document_date,tax_date,period,memo,kind,operation,role,posted_at,fingerprint)
    VALUES(?,?,?,?,?,?,?,?,'TAX-05 bench detail','normal','journal','normal',?,?)`);
  const line = db.prepare("INSERT INTO journal_lines VALUES(?,?,?,?,?,?,?,?,?)");
  const seal = db.prepare("INSERT INTO journal_seals VALUES(?,?,?)");
  const audit = db.prepare(`INSERT INTO audit SELECT 'LOCAL','LOCAL',?,coalesce(max(sequence),0)+1,
    'journal.confirm',?,'LOCAL',?,? FROM audit WHERE company_id=?`);
  let turnover = Number(
    db
      .prepare(`SELECT s.turnover_minor FROM journal_entries e JOIN journal_seals s
        ON s.company_id=e.company_id AND s.entry_id=e.id ORDER BY e.sequence DESC LIMIT 1`)
      .pluck()
      .get(),
  );
  type Line = { account: string; dimensions: string; net: number };
  return (n: number, date: string, lines: readonly Line[]) => {
    const id = benchId(n),
      key = benchId(n + 1_000_000),
      sourceRef = `bench-tax-${n}`;
    const fingerprint = createHash("sha256").update(`tax05-v1:${id}`).digest("hex");
    const result = JSON.stringify({
      company: COMPANY,
      sourceRef,
      idempotencyKey: key,
      draftId: id,
      draftRevision: 1,
      fingerprint,
      operation: "journal",
      module: "TRADE",
      journalIds: [id],
      postedAt: RECORDED_AT,
    });
    receipt.run(COMPANY, key, fingerprint, result, key, sourceRef);
    const month = date.slice(0, 7);
    entry.run(COMPANY, id, key, sourceRef, date, date, date, month, RECORDED_AT, fingerprint);
    for (const [index, { account, dimensions, net }] of lines.entries()) {
      const [debit, credit] = [Math.max(net, 0), Math.max(-net, 0)];
      line.run(COMPANY, id, index + 1, month, account, debit, credit, dimensions, evidence);
    }
    turnover += lines.reduce((sum, { net }) => sum + Math.max(net, 0), 0);
    seal.run(COMPANY, id, turnover);
    audit.run(COMPANY, sourceRef, result, RECORDED_AT, COMPANY);
  };
}

/** Each entry: ten details of consecutive groups and one balancing line on a general account. */
function seedDetails(filename: string) {
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    const write = journalWriter(db);
    let n = 0;
    db.transaction(() => {
      for (const load of Object.values(taxLoad)) {
        const date = `${load.taxPeriod}-15`;
        for (let first = 0; first < load.details; first += DETAILS_PER_ENTRY) {
          const lines = Array.from({ length: DETAILS_PER_ENTRY }, (_, k) =>
            detail(load, first + k),
          );
          const net = lines.reduce((sum, line) => sum + line.net, 0);
          write(++n, date, [...lines, { account: BALANCING_ACCOUNT, dimensions: "{}", net: -net }]);
        }
      }
    })();
    db.exec("ANALYZE");
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
}

/** Every period has exactly its details and groups unsettled, through the production query. */
export function assertTaxFixture(filename: string) {
  const db = new Database(filename, { readonly: true });
  try {
    const shape = Object.entries(taxLoad).map(([name, load]) => {
      const rows = db
        .prepare(unsettledDetailsSql)
        .all(
          COMPANY,
          `${load.taxPeriod}-01`,
          `${load.taxPeriod}-31`,
          "TRADE",
          COMPANY,
          COMPANY,
        ) as {
        account_code: string;
        dimensions: string;
        net_minor: number;
      }[];
      const groups = new Set(rows.map((row) => `${row.account_code}|${row.dimensions}`)).size;
      const amountMinor = -rows.reduce((sum, row) => sum + row.net_minor, 0);
      assert.equal(rows.length, load.details, `${name} details`);
      assert.equal(groups, load.groups, `${name} groups`);
      return { name, taxPeriod: load.taxPeriod, details: rows.length, groups, amountMinor };
    });
    assert.equal(shape.find((item) => item.name === "C")?.amountMinor, BASELINE_PAYABLE_MINOR);
    assert.equal(db.prepare("SELECT count(*) FROM tax_position_events").pluck().get(), 0);
    assert.equal(
      db.prepare("SELECT sum(debit_minor)-sum(credit_minor) FROM journal_lines").pluck().get(),
      0,
    );
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    return shape;
  } finally {
    db.close();
  }
}

/** Digest of every seeded row, the settlement account with its history and the settings: equal
 * across runs (fixed ids and times). */
function seededDigest(filename: string) {
  const db = new Database(filename, { readonly: true });
  try {
    const digest = createHash("sha256");
    for (const sql of [
      "SELECT * FROM receipts WHERE source_ref LIKE 'bench-tax-%' ORDER BY receipt_key",
      "SELECT * FROM journal_entries WHERE id LIKE 'bench-tax-%' ORDER BY id",
      "SELECT * FROM journal_lines WHERE entry_id LIKE 'bench-tax-%' ORDER BY entry_id,line_no",
      "SELECT * FROM tax_settlement_settings ORDER BY company_id,revision",
      `SELECT * FROM accounts WHERE code='${SETTLEMENT_ACCOUNT}' ORDER BY company_id`,
      `SELECT * FROM config_history WHERE kind='account' AND config_key='${SETTLEMENT_ACCOUNT}'
        ORDER BY company_id,revision`,
    ])
      for (const row of db.prepare(sql).iterate()) digest.update(`${JSON.stringify(row)}\n`);
    return digest.digest("hex");
  } finally {
    db.close();
  }
}

export async function generateTaxFixture(filename: string) {
  const trade = await generateTradeFixture(filename);
  console.info("TAX-05: adding the settlement setup and the seeded tax details");
  await saveSettlementSetup(filename);
  seedDetails(filename);
  const tax = assertTaxFixture(filename);
  const seed = "tax05-v1";
  return { seed, recordedAt: RECORDED_AT, trade, tax, logicalSha256: seededDigest(filename) };
}
