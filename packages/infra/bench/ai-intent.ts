// AI-02 AC10 (D851): the intent prefilter's hot read over 10,000 parties and 10,000 products,
// through the production worker dispatch (`executorAiReads`' intent context), 4 warmups + 24 samples.
// AI-07 AC8 (D865): on the same file, order and quote intents end to end (demo adapter, preview
// included) through the production wiring `composeAiAssistant` + `executorAiReads`.
// AI-11 AC8 (D881): the stocktake intent on its own file (bench/ai-intent-count.ts); AI-13 AC9
// (D906) the receipt intent over 10,000 open items on its own (bench/ai-intent-settlement.ts).
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { aiIntentLimits } from "@erp/core/domain";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { composeAiAssistant, executorAiReads } from "../src/ai-composition.ts";
import { seedIntentFile } from "../test/support/ai-intent-file.ts";
import { countIntentScenario } from "./ai-intent-count.ts";
import { settlementIntentScenario } from "./ai-intent-settlement.ts";

const warmups = 4;
const samples = 24;
const budgetMs = 1000;
/** Names a partner and a product deep in code order: the prefilter must rank named ones first. */
const input = { company: "DEFAULT", month: "2026-01", prompt: "向 Partner 9876 赊购 Product 4321" };
const tradeInputs = {
  order: { company: "DEFAULT", month: "2026-01", prompt: "下一张采购订单" },
  quote: { company: "DEFAULT", month: "2026-01", prompt: "给客户报价 5 件" },
} as const;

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
  await seedIntentFile(filename);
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

/** Times `run` over the warmups and samples; p50 and p95 of the samples. */
async function sample(run: () => Promise<void>) {
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    await run();
    if (iteration >= warmups) rawMs.push(performance.now() - started);
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const at = (share: number) => sorted[Math.ceil(samples * share) - 1] ?? Number.NaN;
  return { p50Ms: at(0.5), p95Ms: at(0.95), rawMs };
}

export async function aiIntentBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-intent-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  try {
    await seed(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const read = executor.services().aiContext.intent;
    const context = await sample(async () => {
      const result = await read(input);
      if (
        result.parties.length > aiIntentLimits.parties ||
        result.products.length > aiIntentLimits.products ||
        !result.parties.some((party) => party.name === "Partner 9876") ||
        !result.products.some((product) => product.name === "Product 4321")
      )
        throw new Error("AI intent benchmark returned an invalid prefilter");
    });
    const { aiIntent } = await composeAiAssistant(
      { provider: "demo" },
      executorAiReads(executor.services()),
    );
    if (!aiIntent) throw new Error("AI intent benchmark needs the demo intent service");
    const trade = async (kind: keyof typeof tradeInputs) =>
      sample(async () => {
        const result = await aiIntent.intent(tradeInputs[kind]);
        if (result?.status !== "candidate" || result.kind !== kind)
          throw new Error(`AI intent benchmark: ${kind} returned ${JSON.stringify(result)}`);
      });
    const endToEnd = {
      order: await trade("order"),
      quote: await trade("quote"),
      count: await countIntentScenario(directory, sample),
      settlement: await settlementIntentScenario(directory, sample),
    };
    for (const [kind, { p95Ms }] of Object.entries({ context, ...endToEnd }))
      if (!(p95Ms <= budgetMs)) throw new Error(`AI intent ${kind} p95 ${p95Ms}ms > ${budgetMs}ms`);
    const { p50Ms, p95Ms, rawMs } = context;
    return {
      kind: "production-worker-ai-intent-context-read",
      rowsPerKind: rows,
      warmups,
      samples,
      p50Ms,
      p95Ms,
      p95BudgetMs: budgetMs,
      readWorkers: executor.readers,
      rawMs,
      endToEnd,
      note: "Independent synthetic ledger; the AI-02 intent context (prefiltered parties and products, accounts, taxes, dimensions) read through the production worker. endToEnd: AI-07 order and quote intents through composeAiAssistant(demo) + executorAiReads, preview included; AI-11 count: a fake adapter counts 20 stock products with 50 movements each, previewDraft included; AI-13 settlement: a fake adapter receives 30,000.00 from a customer with 10,000 open items, the first 51 read and previewSettlement included. No model call.",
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
