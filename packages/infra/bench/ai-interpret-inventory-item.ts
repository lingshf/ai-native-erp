// AI-15 AC10 (D995): the `inventoryItem` interpret context of one stock product with 10,000
// movements and 50 open layers in the INV-08 ledger (2,000 stock products, 160,000 movements),
// read through the production worker dispatch (`aiContext.interpret`), 4 warmups + 24 samples,
// p95 ≤ 1,000 ms. The product is SKU0000 cloned: 4,975 one-unit layers each used up by one issue,
// then 50 open ones. `asOf` is its last receipt day, so the balance is summed from all 10,000
// signed movements, the costlier of the two balance paths. No model call.
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { layerDay, seedLayeredProduct } from "../test/support/ai-interpret-inventory-layers.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { generateInventoryFixture } from "./inventory-fixture.ts";
import { productCode } from "./inventory-history.ts";
import { machine } from "./trade-http.ts";

const BUDGET_MS = 1000;
const COMPANY = "DEFAULT";
const PRODUCT = "WIDE";
const OPEN = 50;
const EXHAUSTED = 4975;
const MOVEMENTS = OPEN + 2 * EXHAUSTED;
const LAST_DAY = layerDay(OPEN + EXHAUSTED - 1);

async function measureContext(filename: string) {
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  const input = {
    company: COMPANY,
    month: LAST_DAY.slice(0, 7),
    scope: { kind: "inventoryItem" as const, product: PRODUCT, asOf: LAST_DAY },
    teaching: true,
    language: "zh" as const,
  };
  try {
    const read = executor.services().aiContext.interpret;
    const rawMs: number[] = [];
    for (let iteration = 0; iteration < warmups + samples; iteration++) {
      const started = performance.now();
      const context = await read(input);
      const elapsed = performance.now() - started;
      if (context.scope !== "inventoryItem") throw new Error("not an inventoryItem context");
      assert.equal(context.movementCount, MOVEMENTS, "every movement counted");
      assert.equal(context.balance.quantity, String(OPEN), "the open units");
      assert.equal(context.layers.length, 10, "the first 10 open layers");
      assert.equal(context.omittedLayers, OPEN - 10, "the rest of the open layers");
      assert.equal(context.exhaustedLayers, EXHAUSTED, "the used-up layers");
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    return { ...summarize(rawMs), readWorkers: executor.readers };
  } finally {
    await executor.close();
  }
}

export async function aiInterpretInventoryItemBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-inventory-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await generateInventoryFixture(filename);
    const seed = { company: COMPANY, from: productCode(0), code: PRODUCT };
    seedLayeredProduct(filename, { ...seed, open: OPEN, exhausted: EXHAUSTED });
    const context = await measureContext(filename);
    return {
      kind: "production-worker-ai-interpret-inventory-item-context-read",
      ledger: `INV-08 (2,000 stock products), plus one product with ${MOVEMENTS} movements, ${OPEN} open and ${EXHAUSTED} used-up layers`,
      warmups,
      samples,
      machine: machine(),
      context: { ...context, p95BudgetMs: BUDGET_MS },
      pass: context.p95Ms <= BUDGET_MS,
      note: "The AI-15 inventoryItem context (balance as of the last day, per-kind totals, first 10 open layers and the layer counts) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error("Usage: node packages/infra/bench/ai-interpret-inventory-item.ts OUTPUT.json");
  const result = await aiInterpretInventoryItemBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { p50Ms, p95Ms } = result.context;
  console.log(JSON.stringify({ output, p50Ms, p95Ms }));
  if (!result.pass) throw new Error(`AI-15 inventoryItem context p95 ${p95Ms}ms > ${BUDGET_MS}ms`);
}
