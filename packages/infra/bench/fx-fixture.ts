// FX-10a (fx design §12, D794): the trade capacity fixture plus ten fictional foreign currencies,
// a year of spot rates and twelve month-end closing rates each, one FX settings revision and a USD
// cash account, all saved untimed through the production services with a fixed recorded_at.
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { FxService, MasterDataService } from "@erp/core/application";
import { convertToAccounting } from "@erp/core/domain";
import type { AccountInput, TradeInvoiceCommand } from "@erp/core/domain";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { generateTradeFixture, partyCode, siteCode, tradeLoad } from "./trade-fixture.ts";

export const COMPANY = "DEFAULT";
export const RECORDED_AT = "2026-01-01T00:00:00.000Z";
const YEAR = 2026;
const DAYS = 365;
const MONTHS = 12;
const RATE_SCALE = 100_000_000;
/** Ten fictional currencies: code, scale, quotation factor and the year's base rate × 10^8. */
const CURRENCIES = [
  ["USD", 2, 1, 710_000_000],
  ["EUR", 2, 1, 780_000_000],
  ["JPY", 0, 100, 470_000_000],
  ["GBP", 2, 1, 910_000_000],
  ["HKD", 2, 1, 91_000_000],
  ["CHF", 2, 1, 820_000_000],
  ["AUD", 2, 1, 460_000_000],
  ["CAD", 2, 1, 520_000_000],
  ["SGD", 2, 1, 530_000_000],
  ["KRW", 0, 1000, 510_000_000],
] as const;
/** F1's effective-rate day and F2's invoice day: a spot day inside an open trade period. */
export const INVOICE_DAY = "2026-06-20";
export const USD_CASH_ACCOUNT = "1010";
/** Ordinary P&L accounts of the one FX settings revision (§6.5). */
export const SETTINGS_ACCOUNTS = {
  realizedGain: ["6601", "REVENUE", "otherRevenue"],
  realizedLoss: ["6602", "EXPENSE", "otherExpense"],
  unrealizedGain: ["6603", "REVENUE", "otherRevenue"],
  unrealizedLoss: ["6604", "EXPENSE", "otherExpense"],
} as const;
export const fxLoad = Object.freeze({
  currencies: CURRENCIES.length,
  spotDays: DAYS,
  closingMonths: MONTHS,
  rates: CURRENCIES.length * (DAYS + MONTHS),
  settingsRevisions: 1,
});

/** Day `index` of the fixture year, `YYYY-MM-DD`. */
const yearDay = (index: number) =>
  new Date(Date.UTC(YEAR, 0, 1 + index)).toISOString().slice(0, 10);
/** The last day of month `month` (0-based) of the fixture year. */
const monthEnd = (month: number) =>
  new Date(Date.UTC(YEAR, month + 1, 0)).toISOString().slice(0, 10);
const dayIndex = (day: string) =>
  Math.round((Date.parse(`${day}T00:00:00Z`) - Date.UTC(YEAR, 0, 1)) / 86_400_000);
export const formatRate = (rateE8: number) =>
  `${Math.floor(rateE8 / RATE_SCALE)}.${String(rateE8 % RATE_SCALE).padStart(8, "0")}`;

/** USD minor units at rate × 10^8 (factor 1) in CNY minor units, as the production conversion. */
export function usdAccounting(usdMinor: number, rateE8: number) {
  const conversion = {
    rateE8: BigInt(rateE8),
    factor: 1n,
    transactionScale: 2,
    accountingScale: 2,
  };
  const converted = convertToAccounting(BigInt(usdMinor), conversion);
  assert.ok(converted.ok, "USD conversion");
  return Number(converted.amountMinor);
}

/** The fixture's rate of currency `c` on `day`: a small deterministic daily drift on its base. */
export function fixtureRate(code: string, day: string) {
  const currency = CURRENCIES.find(([candidate]) => candidate === code);
  assert.ok(currency, `unknown fixture currency ${code}`);
  const [, , factor, baseE8] = currency;
  const index = dayIndex(day);
  return { rate: formatRate(baseE8 + (index % 30) * 12_345 + index * 7), factor };
}

/** Every seeded rate, spot days first then the month-end closings, each with its `bench-fx-n` note. */
function seededRates() {
  const rates = CURRENCIES.flatMap(([currency]) =>
    [
      ...Array.from({ length: DAYS }, (_, d) => ({ type: "spot" as const, day: yearDay(d) })),
      ...Array.from({ length: MONTHS }, (_, m) => ({ type: "closing" as const, day: monthEnd(m) })),
    ].map(({ type, day }) => ({ type, currency, validFrom: day, ...fixtureRate(currency, day) })),
  );
  return rates.map((rate, n) => ({ ...rate, note: `bench-fx-${n + 1}` }));
}

const account = (
  code: string,
  name: string,
  category: AccountInput["category"],
  reportGroup: AccountInput["reportGroup"],
): AccountInput => ({
  code,
  name,
  category,
  reportGroup,
  purpose: "general",
  controlModule: null,
  normalSide: category === "ASSET" || category === "EXPENSE" ? "DEBIT" : "CREDIT",
  contraOf: null,
  manualAllowed: true,
  active: true,
});

/** Accounts, currencies, rates, the USD cash account and the settings via the production services. */
async function saveFxSetup(filename: string) {
  const store = createMasterDataStore({ filename });
  const now = () => RECORDED_AT;
  try {
    const master = new MasterDataService(store, now);
    await master.saveAccount(
      COMPANY,
      account(USD_CASH_ACCOUNT, "Synthetic USD cash", "ASSET", "cash"),
      0,
    );
    for (const [field, [code, category, group]] of Object.entries(SETTINGS_ACCOUNTS))
      await master.saveAccount(COMPANY, account(code, `Synthetic ${field}`, category, group), 0);
    const fx = new FxService(store, now);
    for (const [code, scale] of CURRENCIES) await fx.registerCurrency(COMPANY, { code, scale });
    for (const rate of seededRates()) await fx.addRate(COMPANY, rate);
    await fx.registerAccountCurrency(COMPANY, { account: USD_CASH_ACCOUNT, currency: "USD" });
    const accounts = Object.fromEntries(
      Object.entries(SETTINGS_ACCOUNTS).map(([field, [code]]) => [field, code]),
    ) as Record<keyof typeof SETTINGS_ACCOUNTS, string>;
    await fx.saveSettings(COMPANY, { ...accounts, effectiveFrom: yearDay(0) });
  } finally {
    await store.close();
  }
}

/** Currencies, rates, settings and the USD account are exactly as seeded; no FX amounts yet. */
export function assertFxFixture(filename: string) {
  const db = new Database(filename, { readonly: true });
  try {
    const count = (sql: string) => Number(db.prepare(sql).pluck().get());
    const shape = {
      currencies: count(`SELECT count(*) FROM currencies c JOIN ledger_companies l
        USING(company_id) WHERE c.code<>l.currency AND c.active=1`),
      spotRates: count("SELECT count(*) FROM fx_rates WHERE rate_type='spot' AND version=1"),
      closingRates: count("SELECT count(*) FROM fx_rates WHERE rate_type='closing' AND version=1"),
      rates: count("SELECT count(*) FROM fx_rates"),
      settingsRevisions: count("SELECT count(*) FROM fx_settings"),
      usdAccounts: count(`SELECT count(*) FROM account_currencies
        WHERE account='${USD_CASH_ACCOUNT}' AND currency='USD'`),
      itemAmounts: count("SELECT count(*) FROM fx_item_amounts"),
      currencyLines: count("SELECT count(*) FROM journal_line_currency"),
    };
    assert.deepEqual(shape, {
      currencies: fxLoad.currencies,
      spotRates: fxLoad.currencies * fxLoad.spotDays,
      closingRates: fxLoad.currencies * fxLoad.closingMonths,
      rates: fxLoad.rates,
      settingsRevisions: fxLoad.settingsRevisions,
      usdAccounts: 1,
      itemAmounts: 0,
      currencyLines: 0,
    });
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    return shape;
  } finally {
    db.close();
  }
}

/** Digest of every seeded FX row and the added accounts: equal across runs (fixed times). */
function seededDigest(filename: string) {
  const db = new Database(filename, { readonly: true });
  try {
    const codes = [USD_CASH_ACCOUNT, ...Object.values(SETTINGS_ACCOUNTS).map(([code]) => code)];
    const digest = createHash("sha256");
    for (const sql of [
      "SELECT * FROM currencies ORDER BY company_id,code",
      "SELECT * FROM fx_rates ORDER BY company_id,rate_type,currency,valid_from,version",
      "SELECT * FROM account_currencies ORDER BY company_id,account",
      "SELECT * FROM fx_settings ORDER BY company_id,revision",
      `SELECT * FROM accounts WHERE code IN (${codes.map((code) => `'${code}'`).join()})
        ORDER BY company_id,code`,
    ])
      for (const row of db.prepare(sql).iterate()) digest.update(`${JSON.stringify(row)}\n`);
    return digest.digest("hex");
  } finally {
    db.close();
  }
}

/** A fresh 100-line USD sales invoice to the fixture's AR party, each line on its own SITE. */
export function usdSale(): TradeInvoiceCommand {
  return {
    company: COMPANY,
    documentId: randomUUID(),
    side: "AR",
    party: partyCode(1),
    externalInvoice: `BENCH-FX-${randomUUID()}`,
    currency: "USD",
    accountingDate: INVOICE_DAY,
    documentDate: INVOICE_DAY,
    taxDate: INVOICE_DAY,
    orderId: null,
    priceIncludesTax: false,
    rounding: "document",
    headerDimensions: {},
    matchingException: null,
    lines: Array.from({ length: tradeLoad.invoiceLines }, (_, index) => ({
      lineId: `L${index}`,
      product: "AR",
      taxCode: "VAT",
      quantity: "1",
      unitPrice: "10.99",
      discountPercent: "2",
      taxableCharge: "0.03",
      orderLineId: null,
      dimensions: { DEPT: index % 2 ? "A" : "B", COST: "A", SITE: siteCode(index) },
    })),
  };
}

export async function generateFxFixture(filename: string) {
  const trade = await generateTradeFixture(filename);
  console.info("FX-10a: adding fictional currencies, rates, FX settings and a USD cash account");
  await saveFxSetup(filename);
  const raw = new Database(filename);
  try {
    raw.exec("ANALYZE");
    raw.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    raw.close();
  }
  const fx = assertFxFixture(filename);
  return {
    seed: "fx10a-v1",
    recordedAt: RECORDED_AT,
    trade,
    fx,
    logicalSha256: seededDigest(filename),
  };
}
