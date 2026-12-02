import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  inventoryMovementPageSchema,
  inventoryPageSchema,
  tradeInvoicePreviewSchema,
  tradeInvoiceReceiptSchema,
  tradeReconciliationSchema,
  type InventoryBalanceDto,
} from "@erp/core/contracts";
import type { TradeInvoiceCommand } from "@erp/core/domain";
import { measureCounts } from "./inventory-counts.ts";
import { fixedId, generateInventoryFixture, subledgerMinor } from "./inventory-fixture.ts";
import {
  INVENTORY_ACCOUNT,
  inventoryLoad,
  type ProductExpectation,
  productCode,
  type StockBalance,
} from "./inventory-history.ts";
import { measureReturns } from "./inventory-returns-scenarios.ts";
import { partyCode, siteCode } from "./trade-fixture.ts";
import { machine, samples, startProduction, summarizeTradeSamples, warmups } from "./trade-http.ts";

/** INV-AC-13 budgets (inventory design §12): hot reads and 100-line posting. */
const READ_BUDGET_MS = 1_000;
const POSTING_BUDGET_MS = 2_000;
const PAGE_SIZE = 100;
const SALE_LINES = 100;
const SALE_UNITS = "15";
const SALE_DAY = "2026-06-20";
const RECONCILIATION_MONTH = "2026-06";
const MOVEMENT_PRODUCT = 1_000;
/** Fixed-id ranges for measured documents and their idempotency keys. */
const PREVIEW_IDS = 10_000;
const CONFIRM_IDS = 20_000;
const CONFIRM_KEYS = 30_000;
/** S1–S6 (INV-08), S7–S9 for the purchase and the sale direction (INV-13), S10–S14 (INV-19). */
const SCENARIO_COUNT = 20;
const output = resolve("artifacts", "ci", "inventory");

type Server = Awaited<ReturnType<typeof startProduction>>;
interface Sample {
  readonly ms: number;
  readonly bytes: number;
}
type Scenario = Omit<ReturnType<typeof summarizeTradeSamples>, "budgetMs"> & {
  readonly name: string;
  readonly path: string;
  readonly budgetMs: number | null;
  readonly responseBytes: number[];
  /** How the ledger is put back between samples, where a sample writes (INV-AC-29). */
  readonly reset?: string;
};
export type { Scenario, Server };
export type Measure = typeof measure;

/** With no budget (INV-19's 2,000-line counts) the numbers are recorded and nothing is gated. */
function summarize(rawMs: readonly number[], budgetMs: number | null) {
  if (budgetMs !== null) return summarizeTradeSamples(rawMs, budgetMs);
  const stats = summarizeTradeSamples(rawMs, Number.MAX_SAFE_INTEGER);
  return { ...stats, budgetMs: null, pass: true, d18: false };
}

/** Warm-up runs are discarded; each sample is one complete request with its assertions. */
async function measure(
  name: string,
  path: string,
  budgetMs: number | null,
  run: (iteration: number) => Promise<Sample>,
  reset?: string,
): Promise<Scenario> {
  const rawMs: number[] = [],
    responseBytes: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const sample = await run(iteration);
    if (iteration < warmups) continue;
    rawMs.push(sample.ms);
    responseBytes.push(sample.bytes);
  }
  const summary = summarize(rawMs, budgetMs);
  console.info(JSON.stringify({ name, ...summary, ...(reset ? { reset } : {}) }));
  return { name, path, ...summary, responseBytes, ...(reset ? { reset } : {}) };
}

function assertBalances(
  items: readonly InventoryBalanceDto[],
  expected: readonly ProductExpectation[],
  pick: (product: ProductExpectation) => StockBalance,
) {
  assert.equal(items.length, PAGE_SIZE);
  items.forEach((item, index) => {
    assert.equal(item.product, productCode(index));
    const balance = pick(expected[index]);
    assert.equal(item.quantityMicros, balance.quantityMicros, item.product);
    assert.equal(item.valueMinor, balance.valueMinor, item.product);
  });
}

async function measureReads(server: Server, expected: readonly ProductExpectation[]) {
  const list = `/api/v1/trade/inventory?company=DEFAULT&limit=${PAGE_SIZE}`;
  const listAsOf = `${list}&asOf=${inventoryLoad.asOf}`;
  const product = productCode(MOVEMENT_PRODUCT);
  const movements = `/api/v1/trade/inventory/${product}/movements?company=DEFAULT&limit=${PAGE_SIZE}`;
  const reconciliation = `/api/v1/trade/reports/reconciliation?company=DEFAULT&month=${RECONCILIATION_MONTH}`;
  return [
    await measure("S3-inventory-list-100", list, READ_BUDGET_MS, async () => {
      const result = await server.http(list, inventoryPageSchema);
      assertBalances(result.value.items, expected, (balance) => balance.current);
      assert.ok(result.value.nextCursor);
      return result;
    }),
    await measure("S4-inventory-list-as-of-100", listAsOf, READ_BUDGET_MS, async () => {
      const result = await server.http(listAsOf, inventoryPageSchema);
      assertBalances(result.value.items, expected, (balance) => balance.asOf);
      assert.ok(result.value.nextCursor);
      return result;
    }),
    await measure("S5-inventory-movements-100", movements, READ_BUDGET_MS, async () => {
      const result = await server.http(movements, inventoryMovementPageSchema);
      const last = result.value.items.at(-1);
      assert.equal(result.value.items.length, inventoryLoad.movementsPerProduct);
      assert.equal(last?.balanceQuantityMicros, expected[MOVEMENT_PRODUCT].current.quantityMicros);
      assert.equal(last?.balanceValueMinor, expected[MOVEMENT_PRODUCT].current.valueMinor);
      return result;
    }),
    await measure("S6-reconciliation-with-inventory", reconciliation, READ_BUDGET_MS, async () => {
      const result = await server.http(reconciliation, tradeReconciliationSchema);
      assertReconciliation(result.value.rows, subledgerMinor(expected));
      return result;
    }),
  ];
}

type ReconciliationRows = ReturnType<typeof tradeReconciliationSchema.parse>["rows"];
function assertReconciliation(rows: ReconciliationRows, inventorySubledger: number) {
  for (const row of rows) {
    assert.equal(row.otherSourceMinor, row.glMinor - row.tradeGlMinor - row.openingGlMinor);
    assert.equal(
      row.tradeDifferenceMinor,
      row.tradeGlMinor + row.openingGlMinor - row.subledgerMinor,
    );
  }
  // The synthetic movements carry no GL and S6 runs before S1/S2 post anything, so account 1250
  // has no GL at all: its difference is exactly minus the subledger.
  const inventory = rows.find((row) => row.account === INVENTORY_ACCOUNT);
  assert.ok(inventory, `reconciliation has no ${INVENTORY_ACCOUNT} row`);
  assert.equal(inventory.glMinor, 0);
  assert.equal(inventory.tradeGlMinor, 0);
  assert.equal(inventory.openingGlMinor, 0);
  assert.equal(inventory.subledgerMinor, inventorySubledger);
  assert.equal(inventory.tradeDifferenceMinor, -inventorySubledger);
}

/**
 * A 100-line sale; line n of the i-th invoice sells 15 units of a different product, so it
 * crosses two 10-unit layers. Successive invoices walk through all products.
 */
function sale(firstId: number, iteration: number): TradeInvoiceCommand {
  const n = firstId + iteration;
  return {
    company: "DEFAULT",
    documentId: fixedId(n),
    side: "AR",
    party: partyCode(1),
    externalInvoice: `INV08-SALE-${n}`,
    currency: "CNY",
    accountingDate: SALE_DAY,
    documentDate: SALE_DAY,
    taxDate: SALE_DAY,
    orderId: null,
    priceIncludesTax: false,
    rounding: "document",
    headerDimensions: {},
    matchingException: null,
    lines: Array.from({ length: SALE_LINES }, (_, line) => ({
      lineId: `L${line}`,
      product: productCode((iteration * SALE_LINES + line) % inventoryLoad.products),
      taxCode: "VAT",
      quantity: SALE_UNITS,
      unitPrice: "20.00",
      discountPercent: "0",
      taxableCharge: "0",
      orderLineId: null,
      dimensions: { DEPT: "A", COST: "A", SITE: siteCode(line) },
    })),
  };
}

type InvoicePreview = ReturnType<typeof tradeInvoicePreviewSchema.parse>;
function assertIssuePlan(preview: InvoicePreview) {
  assert.equal(preview.inventory.lines.length, SALE_LINES);
  for (const line of preview.inventory.lines) {
    assert.equal(line.kind, "issue");
    if (line.kind === "issue") assert.ok(line.consumptions.length >= 2, line.product);
  }
}

async function measurePosting(server: Server) {
  const previewPath = "/api/v1/trade/invoices/preview";
  const confirmPath = "/api/v1/trade/invoices";
  const preview = (command: TradeInvoiceCommand) =>
    server.http(previewPath, tradeInvoicePreviewSchema, command);
  return [
    await measure("S1-stock-invoice-preview-100", previewPath, POSTING_BUDGET_MS, async (i) => {
      const result = await preview(sale(PREVIEW_IDS, i));
      assertIssuePlan(result.value);
      return result;
    }),
    // The prerequisite preview is not timed; confirmation re-validates and commits on its own.
    await measure("S2-stock-invoice-confirm-100", confirmPath, POSTING_BUDGET_MS, async (i) => {
      const command = sale(CONFIRM_IDS, i);
      const planned = await preview(command);
      assertIssuePlan(planned.value);
      const result = await server.http(confirmPath, tradeInvoiceReceiptSchema, {
        command,
        fingerprint: planned.value.fingerprint,
        idempotencyKey: fixedId(CONFIRM_KEYS + i),
        confirmation: "POST",
      });
      assert.equal(result.value.documentId, command.documentId);
      assert.equal(result.value.inventory?.lines.length, SALE_LINES);
      return result;
    }),
  ];
}

async function runScenarios(filename: string, expected: readonly ProductExpectation[]) {
  const server = await startProduction(filename);
  try {
    // Reads go first so they see exactly the generated fixture.
    const reads = await measureReads(server, expected);
    const posting = await measurePosting(server);
    const returns = await measureReturns(server, measure, POSTING_BUDGET_MS);
    const budgets = { readMs: READ_BUDGET_MS, postingMs: POSTING_BUDGET_MS };
    return [...reads, ...posting, ...returns, ...(await measureCounts(server, measure, budgets))];
  } finally {
    await server.close();
  }
}

export async function runInventoryBenchmark() {
  await mkdir(dirname(output), { recursive: true });
  // Repo-local, uniquely owned new fixture only; no path or env override can target a user ledger.
  const directory = await mkdtemp(join(dirname(output), "inventory-fixtures-"));
  const filename = join(directory, "inventory.sqlite");
  const startedAt = new Date().toISOString();
  let scenarios: Scenario[] = [];
  let fixture: Omit<Awaited<ReturnType<typeof generateInventoryFixture>>, "expected"> | undefined;
  try {
    const { expected, ...generated } = await generateInventoryFixture(filename);
    fixture = generated;
    await writeFile(
      `${output}-fixture.json`,
      JSON.stringify({ ...fixture, bytes: (await stat(filename)).size }, null, 2),
    );
    console.info("INV-08: verified fixture shape; starting the production HTTP scenarios");
    scenarios = await runScenarios(filename, expected);
  } finally {
    const pass =
      scenarios.length === SCENARIO_COUNT && scenarios.every((scenario) => scenario.pass);
    await writeFile(
      `${output}.json`,
      JSON.stringify(
        {
          benchmark:
            "INV-08/INV-13/INV-19 production HTTP inventory (INV-AC-13, INV-AC-29, INV-AC-45)",
          startedAt,
          endedAt: new Date().toISOString(),
          environment: machine(),
          load: inventoryLoad,
          warmups,
          samples,
          fixture,
          scenarios,
          pass,
          d18: scenarios.filter((scenario) => scenario.d18).map((scenario) => scenario.name),
        },
        null,
        2,
      ),
    );
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    if (!pass) process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await runInventoryBenchmark();
