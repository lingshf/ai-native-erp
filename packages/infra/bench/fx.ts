// FX-10a/b, FX-11 (fx design §12, D794, D797, D810, D816): FX through production HTTP on the trade
// capacity fixture plus ten currencies and a year of rates (fx-fixture.ts) and F4's 100,000 USD AR
// items (fx-revaluation-fixture.ts). F1 page-head and effective-rate reads ≤ 1 s; F2 preview and
// confirm of a 100-line USD sale ≤ 2 s each; F3 preview and confirm of a partial USD receipt ≤ 2 s
// each; F4 items revaluation preview ≤ 2 s and confirm ≤ 4 s (D820), the confirm bounded by the
// run, not the run history (FX-12), and its reset cancel recorded without a budget (D816). Every
// write is undone untimed so the ledger's balances end as they began.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fxCurrencyPageSchema, fxRatePageSchema, fxRateSchema } from "@erp/core/contracts";
import { COMPANY, INVOICE_DAY, fixtureRate, fxLoad, generateFxFixture } from "./fx-fixture.ts";
import { type LedgerProbe, ledgerProbe } from "./fx-probe.ts";
import { measureRevaluation } from "./fx-revaluation-bench.ts";
import { measureRevaluationTotals } from "./fx-revaluation-totals-bench.ts";
import {
  type RevaluationSeed,
  revaluationLoad,
  seedFxRevaluation,
} from "./fx-revaluation-fixture.ts";
import {
  SALE_CONFIRM_PATH,
  SALE_PREVIEW_PATH,
  cancelSale,
  confirmSale,
  previewSale,
} from "./fx-sale.ts";
import { measureSettlement } from "./fx-settlement-bench.ts";
import { type Server, measure } from "./tax.ts";
import { machine, samples, warmups, startProduction } from "./trade-http.ts";

/** Product guidelines :39-40: hot reads and ≤ 100-line posting. */
const READ_BUDGET_MS = 1_000;
const POSTING_BUDGET_MS = 2_000;
const PAGE_SIZE = 100;
const FX_BASE = `/api/v1/companies/${COMPANY}`;
const CURRENCIES_PATH = `${FX_BASE}/currencies?limit=${PAGE_SIZE}`;
const RATES_PATH = `${FX_BASE}/fx-rates?type=spot&currency=USD&limit=${PAGE_SIZE}`;
const EFFECTIVE_PATH = `${FX_BASE}/fx-rates/effective?type=spot&currency=USD&date=${INVOICE_DAY}`;
/** F1 page head and effective rate; F2, F3 and F4 preview and confirm each; F4's reset cancel;
 * F4's second preview page and run history (FX-13b). */
const SCENARIO_COUNT = 12;
const output = resolve("artifacts", "ci", "fx");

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

/** F2: preview and confirm of the 100-line USD sale; confirmed invoices are cancelled untimed. */
async function measurePosting(server: Server, probe: LedgerProbe) {
  const confirm = async () => {
    const confirmed = await confirmSale(server, probe, await previewSale(server));
    const { documentId, entryId } = confirmed;
    const cancelEntry = await cancelSale(server, documentId, 1, INVOICE_DAY);
    probe.assertCancelled(documentId, [entryId, cancelEntry]);
    return confirmed;
  };
  return [
    await measure(
      "F2-usd-invoice-preview-100",
      SALE_PREVIEW_PATH,
      POSTING_BUDGET_MS,
      async () => (await previewSale(server)).preview,
      "none: preview writes nothing",
    ),
    await measure(
      "F2-usd-invoice-confirm-100",
      SALE_CONFIRM_PATH,
      POSTING_BUDGET_MS,
      confirm,
      "each confirmed invoice cancelled untimed via trade actions (FX-06), then checked closed",
    ),
  ];
}

async function runScenarios(filename: string, seed: RevaluationSeed) {
  const server = await startProduction(filename);
  const probe = ledgerProbe(filename);
  try {
    const before = probe.balances();
    const scenarios = [
      ...(await measureReads(server)),
      ...(await measurePosting(server, probe)),
      ...(await measureSettlement(server, probe, POSTING_BUDGET_MS)),
      ...(await measureRevaluation(server, probe, seed, POSTING_BUDGET_MS)),
      ...(await measureRevaluationTotals(server, seed, POSTING_BUDGET_MS, READ_BUDGET_MS)),
    ];
    assert.deepEqual(probe.balances(), before, "AC5: balances back to their pre-scenario values");
    return { scenarios, balancesRestored: true };
  } finally {
    probe.close();
    await server.close();
  }
}

/** Both fixtures, untimed: FX-10a's then F4's seed, with the shape written as evidence. */
async function generateFixtures(filename: string) {
  const fixture = await generateFxFixture(filename);
  const revaluation = await seedFxRevaluation(filename);
  const bytes = (await stat(filename)).size;
  await writeFile(
    `${output}-fixture.json`,
    JSON.stringify({ ...fixture, revaluation, bytes }, null, 2),
  );
  return { fx: fixture.fx, revaluation };
}

export async function runFxBenchmark() {
  await mkdir(dirname(output), { recursive: true });
  // Repo-local, uniquely owned new fixture only; no path or env override can target a user ledger.
  const directory = await mkdtemp(join(dirname(output), "fx-fixtures-"));
  const filename = join(directory, "fx.sqlite");
  const startedAt = new Date().toISOString();
  let result: Awaited<ReturnType<typeof runScenarios>> | undefined;
  let fixture: Awaited<ReturnType<typeof generateFixtures>> | undefined;
  try {
    fixture = await generateFixtures(filename);
    console.info("FX-10: verified fixture shapes; starting the production HTTP scenarios");
    result = await runScenarios(filename, fixture.revaluation);
  } finally {
    const scenarios = result?.scenarios ?? [];
    const pass =
      scenarios.length === SCENARIO_COUNT && scenarios.every((scenario) => scenario.pass);
    const evidence = {
      benchmark:
        "FX-10a/b, FX-11 production HTTP FX reads, foreign sales invoice, partial receipt and items revaluation (D794, D797, D816)",
      startedAt,
      endedAt: new Date().toISOString(),
      environment: machine(),
      load: { ...fxLoad, revaluation: revaluationLoad },
      warmups,
      samples,
      fixture: fixture && { fx: fixture.fx, revaluation: fixture.revaluation.shape },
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
