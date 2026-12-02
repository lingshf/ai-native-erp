// AI-02 AC10 (D850): the intent prefilter's hot read over 10,000 parties and 10,000 products,
// through the production worker dispatch (`executorAiReads`' intent context), 4 warmups + 24 samples.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { MasterDataService, TradeMasterService } from "@erp/core/application";
import { aiIntentLimits } from "@erp/core/domain";
import { createSqliteStorage } from "../src/storage/index.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { seedTradeMasters } from "../test/support/trade-ledger.ts";

const warmups = 4;
const samples = 24;
const budgetMs = 1000;
/** Names a partner and a product deep in code order: the prefilter must rank named ones first. */
const input = { company: "DEFAULT", month: "2026-01", prompt: "向 Partner 9876 赊购 Product 4321" };

const rows = 10_000;

/** Copies the seeded `source` row of `table` until the company has exactly `rows` of them. */
function fill(db: Database.Database, table: string, source: string, label: string) {
  const columns = db.prepare<[], { name: string }>(`PRAGMA table_info(${table})`).all();
  const select = columns.map(({ name }) => (name === "code" || name === "name" ? "?" : name));
  const copy = db.prepare(
    `INSERT INTO ${table} (${columns.map(({ name }) => name).join(",")}) SELECT ${select.join(",")} FROM ${table} WHERE company_id='DEFAULT' AND code=?`,
  );
  const count = db.prepare<[], { n: number }>(`SELECT count(*) n FROM ${table}`);
  const order = columns
    .map(({ name }) => name)
    .filter((name) => name === "code" || name === "name");
  const existing = count.get()?.n ?? 0;
  for (let index = existing; index < rows; index++) {
    const values = { code: `N${String(index).padStart(5, "0")}`, name: `${label} ${index}` };
    copy.run(...order.map((name) => values[name as "code" | "name"]), source);
  }
  if (count.get()?.n !== rows) throw new Error(`AI intent benchmark needs ${rows} ${table}`);
}

/** The fictional trade masters of the test ledger in DEFAULT, grown to 10,000 parties and products. */
async function seed(filename: string) {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  const store = createMasterDataStore({ filename });
  try {
    const master = new MasterDataService(store);
    await master.initialize(2026);
    await seedTradeMasters(master, new TradeMasterService(store), "DEFAULT", 1);
  } finally {
    await store.close();
  }
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    db.transaction(() => {
      fill(db, "trade_parties", "V1", "Partner");
      fill(db, "trade_products", "RENT", "Product");
    })();
  } finally {
    db.close();
  }
}

export async function aiIntentBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-intent-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  try {
    await seed(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const read = executor.services().aiContext.intent;
    const rawMs: number[] = [];
    for (let iteration = 0; iteration < warmups + samples; iteration++) {
      const started = performance.now();
      const context = await read(input);
      const elapsed = performance.now() - started;
      if (
        context.parties.length > aiIntentLimits.parties ||
        context.products.length > aiIntentLimits.products ||
        !context.parties.some((party) => party.name === "Partner 9876") ||
        !context.products.some((product) => product.name === "Product 4321")
      )
        throw new Error("AI intent benchmark returned an invalid prefilter");
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    const sorted = [...rawMs].sort((a, b) => a - b);
    const p95Ms = sorted[Math.ceil(samples * 0.95) - 1] ?? Number.NaN;
    if (!(p95Ms <= budgetMs)) throw new Error(`AI intent prefilter p95 ${p95Ms}ms > ${budgetMs}ms`);
    return {
      kind: "production-worker-ai-intent-context-read",
      rowsPerKind: rows,
      warmups,
      samples,
      p50Ms: sorted[Math.ceil(samples * 0.5) - 1],
      p95Ms,
      p95BudgetMs: budgetMs,
      readWorkers: executor.readers,
      rawMs,
      note: "Independent synthetic ledger; the AI-02 intent context (prefiltered parties and products, accounts, taxes, dimensions) read through the production worker. No model call.",
    };
  } finally {
    await executor?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
if (import.meta.main) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/ai-intent.ts OUTPUT.json");
  const result = await aiIntentBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { rawMs: _, ...summary } = result;
  console.log(JSON.stringify({ output, ...summary }));
}
