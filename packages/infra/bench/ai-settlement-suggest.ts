// AI-08 AC9 (D866): the `match` suggestion's two reads on the D797 ledger (FX-10a fixture plus F4's
// 100,000 USD AR items) with 10,000 extra CNY AR open items for one customer, through the
// production worker dispatch. Read 1 is the 50-item context; read 2 is the server-side check of a
// 50-line reply plus the settlement preview. 4 warmups + 24 samples each, p95 ≤ 1,000 ms. No model.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { checkSettlementMatch } from "@erp/core/domain";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";
import { partyCode } from "./trade-fixture.ts";

const warmups = 4;
const samples = 24;
const budgetMs = 1000;
const partyItems = 10_000;
const party = partyCode(1);
const ITEM_PREFIX = "30000000-0000-4000-8000-";
/** FX-06's receipt day: its period is open and its accounts are valid (fx-settlement-bench). */
const input = {
  company: COMPANY,
  side: "AR" as const,
  party,
  currency: "CNY",
  date: "2026-07-15",
  amount: "5650.00",
  language: "zh" as const,
};

/** 10,000 open CNY AR items of 113.00 for one customer, dated on the fixture's 2026 journals. */
function seedPartyItems(filename: string) {
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    const source = db.prepare("INSERT INTO trade_item_sources VALUES(?,?,'invoice',?,?,NULL)");
    const item = db.prepare(`INSERT INTO open_items VALUES(?,?,'AR',?,'2130','{}','CNY',?,?,?,?,
      11300,10000,1300,11300,10000,1300,'open',1)`);
    const terms = db.prepare("INSERT INTO trade_invoice_terms VALUES(?,?,'0',0)");
    const segment = db.prepare("INSERT INTO trade_control_segments VALUES(?,?,'{}',11300,11300)");
    const journals = db
      .prepare(`SELECT id,accounting_date day FROM journal_entries WHERE accounting_date>='2026-01-01'
        ORDER BY sequence`)
      .all() as { id: string; day: string }[];
    db.transaction(() => {
      for (let index = 0; index < partyItems; index++) {
        const id = `${ITEM_PREFIX}${String(index).padStart(12, "0")}`;
        const { id: journal, day } = journals[index % journals.length] as (typeof journals)[0];
        source.run(COMPANY, id, `SYNTHETIC-MATCH-${index}`, journal);
        item.run(COMPANY, id, party, day, day, day, day);
        terms.run(COMPANY, id);
        segment.run(COMPANY, id);
      }
    })();
    db.exec("ANALYZE");
    db.pragma("wal_checkpoint(TRUNCATE)");
    return db
      .prepare("SELECT count(*) FROM open_items WHERE party_id=? AND side='AR' AND status='open'")
      .pluck()
      .get(party) as number;
  } finally {
    db.close();
  }
}

async function timed<T>(work: () => Promise<T>, check: (value: T) => void) {
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    check(await work());
    if (iteration >= warmups) rawMs.push(performance.now() - started);
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const p95Ms = sorted[Math.ceil(samples * 0.95) - 1] ?? Number.NaN;
  return { p50Ms: sorted[Math.ceil(samples * 0.5) - 1], p95Ms, rawMs };
}

export async function aiSettlementSuggestBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-match-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    const openForParty = seedPartyItems(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const services = executor.services();
    const read = await timed(
      () => services.aiContext.settlementMatch(input),
      (scope) => {
        if (scope.items.length !== 50 || scope.context.openItems.length !== 50)
          throw new Error("AI match benchmark read did not return 50 items");
      },
    );
    const scope = await services.aiContext.settlementMatch(input);
    const reply = {
      items: scope.context.openItems.map(({ itemId, remainingGross }) => ({
        itemId,
        gross: remainingGross,
      })),
      explanation: "Synthetic",
    };
    const total = scope.items.reduce((sum, item) => sum + item.remainingGross, 0);
    const preview = await timed(
      async () => {
        const checked = checkSettlementMatch(reply, scope.items, total, scope.scale);
        if (checked.issues.length) throw new Error(JSON.stringify(checked.issues));
        return services.tradeDocs.previewSettlement({
          company: COMPANY,
          paymentId: crypto.randomUUID(),
          side: "AR",
          party,
          currency: "CNY",
          accountingDate: input.date,
          documentDate: input.date,
          taxDate: input.date,
          items: checked.lines.map(({ itemId, revision, gross }) => ({
            itemId,
            revision,
            gross,
            takeDiscount: false,
          })),
        });
      },
      (result) => {
        if (result.gross !== total) throw new Error("AI match benchmark preview total differs");
      },
    );
    for (const [name, result] of [
      ["read", read],
      ["check+preview", preview],
    ] as const)
      if (!(result.p95Ms <= budgetMs))
        throw new Error(`AI match ${name} p95 ${result.p95Ms}ms > ${budgetMs}ms`);
    return {
      kind: "production-worker-ai-settlement-suggest-reads",
      ledger:
        "D797 (FX-10a fixture + F4 100,000 USD AR items) + 10,000 CNY AR items for one customer",
      openForParty,
      warmups,
      samples,
      p95BudgetMs: budgetMs,
      readWorkers: executor.readers,
      read,
      checkAndPreview: preview,
      note: "Independent synthetic ledger; read 1 is the 50-item match context, read 2 the server-side reply check plus the 50-line settlement preview, both through the production worker. No model call.",
    };
  } finally {
    await executor?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error("Usage: node packages/infra/bench/ai-settlement-suggest.ts OUTPUT.json");
  const result = await aiSettlementSuggestBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const summary = {
    ...result,
    read: { ...result.read, rawMs: undefined },
    checkAndPreview: { ...result.checkAndPreview, rawMs: undefined },
  };
  console.log(JSON.stringify({ output, ...summary }));
}
