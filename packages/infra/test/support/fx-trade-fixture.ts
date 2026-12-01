// FX-05: the EUR-accounting trade ledger behind the foreign-currency invoice and credit tests —
// the inventory template under an EUR company, USD (scale 2) and JPY (scale 0) registered, CHF
// registered then deactivated, the template spot rates, 20 %, non-deductible 10 % and 0.01 % tax codes,
// foreign posting with the previewed rate, and raw row reads.
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import {
  FxService,
  type FxRateInput,
  MasterDataService,
  type MasterDataStore,
  type TradeInvoicePreview,
  TradeMasterService,
} from "@erp/core/application";
import type {
  JournalPlan,
  TradeInvoiceCommand,
  TradeInvoiceLineInput,
  TradeWrite,
} from "@erp/core/domain";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { type InventoryTestLedger, seedInventoryTemplate } from "./inventory-ledger.ts";
import {
  configBase,
  configWindow,
  invoice,
  line,
  tradeSteps,
  withReadonly,
} from "./trade-ledger.ts";

export const company = "DEFAULT";
/** §4.4 / §5.1 example 1 on 07-01, the acceptance-7/8 rate on 08-01, 0.1 from 09-01, §5.1 example 2. */
export const templateRates: readonly FxRateInput[] = [
  { type: "spot", currency: "USD", validFrom: "2026-07-01", rate: "0.91234567", factor: 1 },
  { type: "spot", currency: "USD", validFrom: "2026-08-01", rate: "0.9", factor: 1 },
  { type: "spot", currency: "USD", validFrom: "2026-09-01", rate: "0.1", factor: 1 },
  { type: "spot", currency: "JPY", validFrom: "2026-07-01", rate: "0.61234567", factor: 100 },
];
export const sideTables = [
  "fx_document_amounts",
  "fx_document_line_amounts",
  "fx_item_amounts",
  "fx_settlement_amounts",
  "fx_action_item_amounts",
  "fx_unrealized_entries",
  "journal_line_currency",
] as const;

const taxCode = (code: string, ratePercent: string, deductiblePercent: string): TradeWrite => ({
  ...configBase,
  kind: "taxCode",
  code,
  data: {
    ...configWindow,
    mode: "ordinary",
    deductiblePercent,
    inputAccount: "1400",
    outputAccount: "2200",
    rates: [{ id: code, from: "2026-01-01", to: "2026-12-31", ratePercent }],
  },
});
const fxTaxCodes = ["V20", "ND10", "MIN", "EXEMPT"];
const taxedConfigs = [
  ["tradeParty", "V1"],
  ["tradeParty", "C1"],
  ["tradeProduct", "RENT"],
  ["tradeProduct", "CONSULT"],
  ["tradeProduct", "BOLT"],
  ["tradeProduct", "NUT"],
] as const;

/** Lets the vendor, the customer and the products use V20, ND10, MIN and EXEMPT. */
async function allowFxTaxCodes(trade: TradeMasterService): Promise<void> {
  for (const [kind, code] of taxedConfigs) {
    const record = await trade.get(company, kind, code);
    if (record.kind !== kind) throw new Error(`Missing ${code}`);
    const allowed = record.data.allowedTaxCodes;
    const allowedTaxCodes = [...allowed, ...fxTaxCodes.filter((tax) => !allowed.includes(tax))];
    await trade.save({
      ...configBase,
      kind,
      code,
      expectedRevision: record.revision,
      data: { ...record.data, allowedTaxCodes },
    } as TradeWrite);
  }
}

async function withStore<T>(filename: string, work: (store: MasterDataStore) => Promise<T>) {
  const store = createMasterDataStore({ filename });
  try {
    return await work(store);
  } finally {
    await store.close();
  }
}

/** Migrates `filename` and creates the EUR company DEFAULT before the inventory template runs. */
async function eurCompany(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  await withStore(filename, (store) =>
    new MasterDataService(store).createCompany({
      code: company,
      name: "Fictional EUR company",
      currency: "EUR",
      scale: 2,
      year: 2026,
      closeMode: "monthly-teaching",
    }),
  );
}

/** The inventory template under EUR plus the FX-05 currencies, rates and tax codes. */
export async function seedFxTradeTemplate(filename: string): Promise<void> {
  await eurCompany(filename);
  await seedInventoryTemplate(filename);
  await withStore(filename, async (store) => {
    const trade = new TradeMasterService(store);
    await trade.save(taxCode("V20", "20", "100"));
    await trade.save(taxCode("ND10", "10", "0"));
    await trade.save(taxCode("MIN", "0.01", "100"));
    await allowFxTaxCodes(trade);
    const fx = new FxService(store);
    for (const [code, scale] of [
      ["USD", 2],
      ["JPY", 0],
      ["CHF", 2],
    ] as const)
      await fx.registerCurrency(company, { code, scale });
    await fx.deactivateCurrency(company, "CHF");
    for (const rate of templateRates) await fx.addRate(company, rate);
  });
  const raw = new Database(filename);
  try {
    raw.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    raw.close();
  }
}

/** A one-unit line of `product` at `unitPrice` under `taxCode`. */
export const fxLine = (
  lineId: string,
  product: string,
  unitPrice: string,
  taxCode: string,
  changes: Partial<TradeInvoiceLineInput> = {},
) => line({ lineId, product, quantity: "1", unitPrice, taxCode, ...changes });
/** A USD invoice dated `day` throughout; AP from V1 unless `changes` says otherwise. */
export const fxInvoice = (
  day: string,
  lines: TradeInvoiceLineInput[],
  changes: Partial<TradeInvoiceCommand> = {},
) =>
  invoice({
    currency: "USD",
    accountingDate: day,
    documentDate: day,
    taxDate: day,
    lines,
    ...changes,
  });
/** The confirm `rate` of a preview: its snapshot's valid-from day and version, if foreign. */
export const rateOf = ({ fx }: TradeInvoicePreview) =>
  fx && { validFrom: fx.rate.validFrom, version: fx.rate.version };

/** Every planned journal line of a preview, in posting order. */
export const planLines = (plan: JournalPlan) => plan.journals.flatMap((journal) => journal.lines);

export interface JournalRow {
  lineNo: number;
  account: string;
  debit: number;
  credit: number;
  currency: string | null;
  debitTxn: number | null;
  creditTxn: number | null;
  rateE8: number | null;
  factor: number | null;
}

/** Foreign posting, rate entry, journal and side-table reads on the test's ledger. */
export function fxSteps(env: InventoryTestLedger) {
  const { ledger } = env;
  const steps = tradeSteps(ledger);
  async function confirmFx(
    command: TradeInvoiceCommand,
    preview: TradeInvoicePreview,
    key = randomUUID(),
  ) {
    const rate = rateOf(preview);
    return ledger.service.confirm({
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: key,
      confirmation: "POST",
      ...(rate && { rate }),
    });
  }
  async function postFx(command: TradeInvoiceCommand, key = randomUUID()) {
    const preview = await ledger.service.preview(command);
    return { preview, receipt: await confirmFx(command, preview, key), key };
  }
  const addRate = (input: FxRateInput) => new FxService(env.store).addRate(company, input);
  const rows = <T = Record<string, unknown>>(sql: string, ...params: unknown[]) =>
    withReadonly(ledger.filename, (raw) => raw.prepare(sql).all(...params) as T[]);
  const sideCounts = () =>
    withReadonly(ledger.filename, (raw) =>
      Object.fromEntries(
        sideTables.map((table) => [
          table,
          raw.prepare(`SELECT count(*) FROM ${table}`).pluck().get() as number,
        ]),
      ),
    );
  /** Every counted business table and the seven side tables. */
  const allCounts = async () => ({ ...steps.counts(), ...(await sideCounts()) });
  /** The lines of one journal entry, each with its `journal_line_currency` row (nulls when none). */
  const entryLines = (entryId: string) =>
    rows<JournalRow>(
      `SELECT l.line_no AS lineNo, l.account_code AS account, l.debit_minor AS debit,
        l.credit_minor AS credit, c.currency, c.debit_txn_minor AS debitTxn,
        c.credit_txn_minor AS creditTxn, c.rate_e8 AS rateE8, c.factor
       FROM journal_lines l LEFT JOIN journal_line_currency c USING(company_id,entry_id,line_no)
       WHERE l.entry_id=? ORDER BY l.line_no`,
      entryId,
    );
  /** Line numbers of `entryId` that carry a currency row. */
  const currencyLines = async (entryId: string) =>
    (await entryLines(entryId)).filter((row) => row.currency !== null).map((row) => row.lineNo);
  return {
    ...steps,
    confirmFx,
    postFx,
    addRate,
    rows,
    sideCounts,
    allCounts,
    entryLines,
    currencyLines,
  };
}
