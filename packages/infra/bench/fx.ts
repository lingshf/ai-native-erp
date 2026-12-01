// FX-10a (fx design §12, D794): FX reads and a 100-line foreign sales invoice through production HTTP
// on the trade capacity fixture plus ten currencies and a year of rates (fx-fixture.ts).
// F1 page-head and effective-rate reads ≤ 1 s; F2 preview and confirm ≤ 2 s each, every confirmed
// invoice cancelled untimed so the ledger's balances end as they began.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import {
  fxCurrencyPageSchema,
  fxRatePageSchema,
  fxRateSchema,
  tradeActionPreviewSchema,
  tradeActionReceiptSchema,
  tradeInvoicePreviewSchema,
  tradeInvoiceReceiptSchema,
} from "@erp/core/contracts";
import {
  COMPANY,
  INVOICE_DAY,
  fixtureRate,
  fxLoad,
  generateFxFixture,
  usdSale,
} from "./fx-fixture.ts";
import { type Server, measure } from "./tax.ts";
import { tradeLoad } from "./trade-fixture.ts";
import { machine, samples, warmups, startProduction } from "./trade-http.ts";

/** Product guidelines :39-40: hot reads and ≤ 100-line posting. */
const READ_BUDGET_MS = 1_000;
const POSTING_BUDGET_MS = 2_000;
const PAGE_SIZE = 100;
const FX_BASE = `/api/v1/companies/${COMPANY}`;
const CURRENCIES_PATH = `${FX_BASE}/currencies?limit=${PAGE_SIZE}`;
const RATES_PATH = `${FX_BASE}/fx-rates?type=spot&currency=USD&limit=${PAGE_SIZE}`;
const EFFECTIVE_PATH = `${FX_BASE}/fx-rates/effective?type=spot&currency=USD&date=${INVOICE_DAY}`;
const PREVIEW_PATH = "/api/v1/trade/invoices/preview";
const CONFIRM_PATH = "/api/v1/trade/invoices";
/** F1 page head, F1 effective rate, F2 preview and F2 confirm. */
const SCENARIO_COUNT = 4;
const output = resolve("artifacts", "ci", "fx");

/** Raw reads of the fixture ledger: balances for AC5 and an entry's currency rows for F2. */
function ledgerProbe(filename: string) {
  const db = new Database(filename, { readonly: true });
  return {
    /** Every nonzero account and original-currency net; equal before and after the cancels. */
    balances: () => ({
      accounts: db
        .prepare(`SELECT account_code AS account, sum(debit_minor-credit_minor) AS net
          FROM journal_lines GROUP BY account_code HAVING net<>0 ORDER BY account_code`)
        .all(),
      currencies: db
        .prepare(`SELECT account, currency, sum(debit_txn_minor-credit_txn_minor) AS net
          FROM journal_line_currency GROUP BY account, currency HAVING net<>0
          ORDER BY account, currency`)
        .all(),
    }),
    currencyLines: (entryId: string) =>
      Number(
        db
          .prepare("SELECT count(*) FROM journal_line_currency WHERE entry_id=?")
          .pluck()
          .get(entryId),
      ),
    close: () => db.close(),
  };
}
type LedgerProbe = ReturnType<typeof ledgerProbe>;

/** F1: the rate page's first screen (currencies and the first USD spot page) and one effective rate. */
async function measureReads(server: Server) {
  const reset = "none: reads write nothing";
  const expected = { validFrom: INVOICE_DAY, version: 1, ...fixtureRate("USD", INVOICE_DAY) };
  const pageHead = async () => {
    const currencies = await server.http(CURRENCIES_PATH, fxCurrencyPageSchema);
    const rates = await server.http(RATES_PATH, fxRatePageSchema);
    assert.equal(currencies.value.items.length, fxLoad.currencies + 1, "foreign plus CNY");
    assert.equal(rates.value.items.length, PAGE_SIZE);
    assert.ok(rates.value.nextCursor);
    return { ms: currencies.ms + rates.ms, bytes: currencies.bytes + rates.bytes };
  };
  const effective = async () => {
    const result = await server.http(EFFECTIVE_PATH, fxRateSchema);
    const { validFrom, version, rate, factor } = result.value;
    assert.deepEqual({ validFrom, version, rate, factor }, expected);
    return result;
  };
  const headPath = `${CURRENCIES_PATH} + ${RATES_PATH}`;
  return [
    await measure("F1-rate-page-head-read", headPath, READ_BUDGET_MS, pageHead, reset),
    await measure("F1-effective-rate-read", EFFECTIVE_PATH, READ_BUDGET_MS, effective, reset),
  ];
}

/** Previews a fresh USD sale and checks its 100 lines, balanced journal and snapshot rate. */
async function previewSale(server: Server) {
  const command = usdSale();
  const preview = await server.http(PREVIEW_PATH, tradeInvoicePreviewSchema, command);
  const { calculation, journal, fx } = preview.value;
  assert.equal(calculation.lines.length, tradeLoad.invoiceLines);
  for (const entry of journal.journals) assert.equal(entry.debit, entry.credit, "balanced journal");
  assert.deepEqual(fx && { validFrom: fx.rate.validFrom, version: fx.rate.version }, {
    validFrom: INVOICE_DAY,
    version: 1,
  });
  const currencyLines = journal.journals[0]?.lines.filter((line) => line.fx).length ?? 0;
  assert.ok(currencyLines >= tradeLoad.invoiceLines, "every revenue line keeps its USD amount");
  return { command, preview, currencyLines };
}

/** Confirms a previewed sale under a new idempotency key and checks its stored currency rows. */
async function confirmSale(server: Server, probe: LedgerProbe, sale: Previewed) {
  const { command, preview, currencyLines } = sale;
  const rate = preview.value.fx?.rate;
  const confirmed = await server.http(CONFIRM_PATH, tradeInvoiceReceiptSchema, {
    command,
    fingerprint: preview.value.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
    rate: rate && { validFrom: rate.validFrom, version: rate.version },
  });
  const receipt = confirmed.value;
  assert.equal(receipt.documentId, command.documentId);
  assert.equal(receipt.gross, preview.value.calculation.gross);
  assert.equal(receipt.journalIds.length, 1);
  assert.equal(probe.currencyLines(receipt.journalIds[0] as string), currencyLines);
  return { ...confirmed, documentId: receipt.documentId };
}
type Previewed = Awaited<ReturnType<typeof previewSale>>;

/** Untimed reset: cancels the confirmed invoice's open item through production HTTP. */
async function cancelSale(server: Server, itemId: string) {
  const command = {
    company: COMPANY,
    actionId: randomUUID(),
    accountingDate: INVOICE_DAY,
    documentDate: INVOICE_DAY,
    taxDate: INVOICE_DAY,
    kind: "cancel",
    itemId,
    revision: 1,
    relatedRevision: null,
    reason: "FX-10a bench reset",
  };
  const preview = await server.http(
    "/api/v1/trade/actions/preview",
    tradeActionPreviewSchema,
    command,
  );
  const receipt = await server.http("/api/v1/trade/actions", tradeActionReceiptSchema, {
    command,
    fingerprint: preview.value.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  assert.equal(receipt.value.journalIds.length, 1);
}

/** F2: preview and confirm of the 100-line USD sale; confirmed invoices are cancelled untimed. */
async function measurePosting(server: Server, probe: LedgerProbe) {
  const confirm = async () => {
    const confirmed = await confirmSale(server, probe, await previewSale(server));
    await cancelSale(server, confirmed.documentId);
    return confirmed;
  };
  return [
    await measure(
      "F2-usd-invoice-preview-100",
      PREVIEW_PATH,
      POSTING_BUDGET_MS,
      async () => (await previewSale(server)).preview,
      "none: preview writes nothing",
    ),
    await measure(
      "F2-usd-invoice-confirm-100",
      CONFIRM_PATH,
      POSTING_BUDGET_MS,
      confirm,
      "each confirmed invoice cancelled untimed via trade actions (FX-06)",
    ),
  ];
}

async function runScenarios(filename: string) {
  const server = await startProduction(filename);
  const probe = ledgerProbe(filename);
  try {
    const before = probe.balances();
    const scenarios = [...(await measureReads(server)), ...(await measurePosting(server, probe))];
    assert.deepEqual(probe.balances(), before, "AC5: balances back to their pre-scenario values");
    return { scenarios, balancesRestored: true };
  } finally {
    probe.close();
    await server.close();
  }
}

export async function runFxBenchmark() {
  await mkdir(dirname(output), { recursive: true });
  // Repo-local, uniquely owned new fixture only; no path or env override can target a user ledger.
  const directory = await mkdtemp(join(dirname(output), "fx-fixtures-"));
  const filename = join(directory, "fx.sqlite");
  const startedAt = new Date().toISOString();
  let result: Awaited<ReturnType<typeof runScenarios>> | undefined;
  let fixture: Awaited<ReturnType<typeof generateFxFixture>> | undefined;
  try {
    fixture = await generateFxFixture(filename);
    const bytes = (await stat(filename)).size;
    await writeFile(`${output}-fixture.json`, JSON.stringify({ ...fixture, bytes }, null, 2));
    console.info("FX-10a: verified fixture shape; starting the production HTTP scenarios");
    result = await runScenarios(filename);
  } finally {
    const scenarios = result?.scenarios ?? [];
    const pass =
      scenarios.length === SCENARIO_COUNT && scenarios.every((scenario) => scenario.pass);
    const evidence = {
      benchmark: "FX-10a production HTTP FX reads and foreign sales invoice (D794)",
      startedAt,
      endedAt: new Date().toISOString(),
      environment: machine(),
      load: fxLoad,
      warmups,
      samples,
      fixture: fixture?.fx,
      balancesRestored: result?.balancesRestored ?? false,
      scenarios,
      pass,
      d18: scenarios.filter((scenario) => scenario.d18).map((scenario) => scenario.name),
    };
    await writeFile(`${output}.json`, JSON.stringify(evidence, null, 2));
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    if (!pass) process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await runFxBenchmark();
