// FX-11 (fx design §12, D797, D810): F4's seed on top of the FX-10a fixture. 100,000 USD AR open
// items written by SQL with their fx_item_amounts, spread over 1,000 dimension keys (100 each) on
// one control account, and 28 consecutive USD closing days in a new period opened for trade.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import Database from "better-sqlite3";
import { DimensionService, FxService, MasterDataService } from "@erp/core/application";
import { tradeDimensionKey } from "@erp/core/domain";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { COMPANY, RECORDED_AT, formatRate, fxLoad, usdAccounting } from "./fx-fixture.ts";
import { partyCode, tradeLoad } from "./trade-fixture.ts";
import { samples, warmups } from "./trade-http.ts";

/** The D797 construction: K keys × 100 single-segment items, 250 two-line units per journal. */
export const revaluationLoad = Object.freeze({
  items: 100_000,
  keys: 1_000,
  closingDays: warmups + samples,
  unitsPerJournal: 250,
});
export const AR_CONTROL_ACCOUNT = "2130";
/** The new period after the fixture's last business day that every D₁…D₂₈ falls in. */
const PERIOD = "2027-01";
const KEY_DIMENSION = "FXK";
const VALID = { from: "2025-01-01", to: "2027-12-31" };
const ITEM_PREFIX = "20000000-0000-4000-8000-";
/** One item: USD 113.00 gross (100.00 net, 13.00 tax). */
const ITEM = { gross: 11_300, net: 10_000, tax: 1_300 };
/** D₁'s closing rate 7.5 × 10^8; each later day adds 0.0001, all above every 2026 spot (≈ 7.10). */
const CLOSING_BASE_E8 = 750_000_000;
const CLOSING_STEP_E8 = 10_000;

/** D₁…D₂₈: consecutive days of the period, strictly increasing. */
export const closingDays = Array.from(
  { length: revaluationLoad.closingDays },
  (_, index) => `${PERIOD}-${String(index + 1).padStart(2, "0")}`,
);
const keyValue = (key: number) => `K${String(key).padStart(4, "0")}`;
/** Every seeded key's journal-line dimensions, sorted. */
export const revaluationKeyDimensions = Array.from({ length: revaluationLoad.keys }, (_, key) =>
  JSON.stringify({ [KEY_DIMENSION]: keyValue(key) }),
).sort();
export const revaluationItemId = (index: number) =>
  `${ITEM_PREFIX}${String(index).padStart(12, "0")}`;

const closingRateE8 = (index: number) => CLOSING_BASE_E8 + index * CLOSING_STEP_E8;

/** The key dimension and its values, the period opened for trade, and the closing rates. */
async function saveRevaluationSetup(filename: string) {
  const raw = new Database(filename);
  try {
    raw
      .prepare("INSERT INTO periods(company_id,month,status,revision) VALUES(?,?,'open',1)")
      .run(COMPANY, PERIOD);
  } finally {
    raw.close();
  }
  const store = createMasterDataStore({ filename });
  const now = () => RECORDED_AT;
  try {
    const master = new MasterDataService(store, now);
    await master.setPeriod(COMPANY, PERIOD, 1, "open", "Synthetic benchmark", true, ["trade"]);
    const dimensions = new DimensionService(store, now);
    const config = { ...VALID, revision: 0, active: true };
    const name = KEY_DIMENSION;
    await dimensions.save(COMPANY, { ...config, kind: "dimension", code: KEY_DIMENSION, name });
    for (let key = 0; key < revaluationLoad.keys; key++) {
      const code = keyValue(key);
      await dimensions.save(COMPANY, {
        ...config,
        kind: "value",
        dimension: name,
        code,
        name: code,
      });
    }
    const fx = new FxService(store, now);
    for (const [index, validFrom] of closingDays.entries()) {
      const rate = formatRate(closingRateE8(index));
      const note = `bench-fx-${fxLoad.rates + index + 1}`;
      await fx.addRate(COMPANY, {
        type: "closing",
        currency: "USD",
        validFrom,
        rate,
        factor: 1,
        note,
      });
    }
  } finally {
    await store.close();
  }
}

type Held = { rateE8: number; gross: number; net: number; tax: number };

/** H₀ of one item booked on `day`: its amounts at that day's version-1 USD spot rate. */
function heldOn(db: Database.Database) {
  const rate = db.prepare(`SELECT rate_e8 FROM fx_rates WHERE company_id=? AND rate_type='spot'
    AND currency='USD' AND valid_from=? AND version=1`);
  const cache = new Map<string, Held>();
  return (day: string): Held => {
    const cached = cache.get(day);
    if (cached) return cached;
    const rateE8 = Number(rate.pluck().get(COMPANY, day));
    const gross = usdAccounting(ITEM.gross, rateE8);
    const net = usdAccounting(ITEM.net, rateE8);
    const held = { rateE8, gross, net, tax: gross - net };
    cache.set(day, held);
    return held;
  };
}

/** The 100,000 items with their source, terms, one segment and H₀ each; returns H₀ counts. */
function insertRevaluationItems(db: Database.Database) {
  const insert = {
    source: db.prepare("INSERT INTO trade_item_sources VALUES(?,?,'invoice',?,?,NULL)"),
    item: db.prepare(`INSERT INTO open_items VALUES(?,?,'AR',?,?,?,'USD',?,?,?,?,
      ${ITEM.gross},${ITEM.net},${ITEM.tax},${ITEM.gross},${ITEM.net},${ITEM.tax},'open',1)`),
    terms: db.prepare("INSERT INTO trade_invoice_terms VALUES(?,?,'0',0)"),
    segment: db.prepare(
      `INSERT INTO trade_control_segments VALUES(?,?,?,${ITEM.gross},${ITEM.gross})`,
    ),
    amounts: db.prepare("INSERT INTO fx_item_amounts VALUES(?,?,'spot','USD',?,1,?,1,?,?,?)"),
  };
  // Sources reuse the fixture's 2026 journals, so every item has a seeded spot rate on its date.
  const journals = db
    .prepare(`SELECT id,accounting_date day FROM journal_entries WHERE accounting_date>='2026-01-01'
      ORDER BY sequence`)
    .all() as { id: string; day: string }[];
  assert.ok(journals.length > 0, "2026 source journals");
  const held = heldOn(db);
  const heldCounts = new Map<number, number>();
  const digest = createHash("sha256");
  for (let index = 0; index < revaluationLoad.items; index++) {
    const id = revaluationItemId(index);
    const { id: journal, day } = journals[index % journals.length] as { id: string; day: string };
    const key = tradeDimensionKey({ [KEY_DIMENSION]: keyValue(index % revaluationLoad.keys) });
    // Odd parties are the fixture's AR customers.
    const party = partyCode((2 * index + 1) % tradeLoad.parties);
    const h = held(day);
    insert.source.run(COMPANY, id, `SYNTHETIC-FX-${index}`, journal);
    insert.item.run(COMPANY, id, party, AR_CONTROL_ACCOUNT, key, day, day, day, day);
    insert.terms.run(COMPANY, id);
    insert.segment.run(COMPANY, id, key);
    insert.amounts.run(COMPANY, id, day, h.rateE8, h.gross, h.net, h.tax);
    heldCounts.set(h.gross, (heldCounts.get(h.gross) ?? 0) + 1);
    digest.update(`${id}:${journal}:${day}:${key}:${h.gross}\n`);
  }
  return { heldCounts, logicalSha256: digest.digest("hex") };
}

/** F4's shape: the items, keys and H₀ rows as seeded, and D₁…D₂₈ distinct and strictly increasing. */
function assertRevaluationFixture(db: Database.Database) {
  const count = (sql: string, ...params: unknown[]) =>
    Number(
      db
        .prepare(sql)
        .pluck()
        .get(...params),
    );
  const like = `${ITEM_PREFIX}%`;
  const days = db
    .prepare(`SELECT valid_from FROM fx_rates WHERE company_id=? AND rate_type='closing'
      AND currency='USD' AND valid_from LIKE ? ORDER BY valid_from`)
    .pluck()
    .all(COMPANY, `${PERIOD}-%`) as string[];
  const shape = {
    items: count("SELECT count(*) FROM open_items WHERE item_id LIKE ? AND currency='USD'", like),
    keys: count(
      "SELECT count(DISTINCT dimension_key) FROM trade_control_segments WHERE item_id LIKE ?",
      like,
    ),
    itemAmounts: count("SELECT count(*) FROM fx_item_amounts WHERE item_id LIKE ?", like),
    closingDays: days.length,
  };
  assert.deepEqual(shape, {
    items: revaluationLoad.items,
    keys: revaluationLoad.keys,
    itemAmounts: revaluationLoad.items,
    closingDays: revaluationLoad.closingDays,
  });
  assert.deepEqual(days, closingDays, "D₁…D₂₈ as seeded");
  assert.ok(days.every((day, index) => index === 0 || day > (days[index - 1] as string)));
  assert.equal(new Set(days).size, days.length, "distinct closing days");
  assert.deepEqual(db.pragma("foreign_key_check"), []);
  return { ...shape, firstDay: days[0], lastDay: days.at(-1) };
}

/** Seeds F4 untimed: services for the setup, one SQL transaction for the items. */
export async function seedFxRevaluation(filename: string) {
  console.info("FX-11: adding F4's period, key dimension, closing days and 100,000 USD AR items");
  await saveRevaluationSetup(filename);
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    const seeded = db.transaction(() => insertRevaluationItems(db))();
    db.exec("ANALYZE");
    db.pragma("wal_checkpoint(TRUNCATE)");
    const shape = assertRevaluationFixture(db);
    const held = [...seeded.heldCounts].map(([grossAccMinor, count]) => ({ grossAccMinor, count }));
    return { seed: "fx10b-v1", shape, held, logicalSha256: seeded.logicalSha256 };
  } finally {
    db.close();
  }
}
export type RevaluationSeed = Awaited<ReturnType<typeof seedFxRevaluation>>;

/** Gain of one run at Dᵢ: every item's closing value at Dᵢ minus its H₀ (U is 0 before each run). */
export function expectedGainMinor(seed: RevaluationSeed, dayIndex: number) {
  const target = usdAccounting(ITEM.gross, closingRateE8(dayIndex));
  return seed.held.reduce(
    (sum, { grossAccMinor, count }) => sum + count * (target - grossAccMinor),
    0,
  );
}
