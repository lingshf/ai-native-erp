// AI-14 AC9 (D981): the `journalEntry` interpret context of one 2,000-line journal over 44
// accounts in the D797 ledger (FX-10a fixture plus F4's 100,000 USD AR items), read through the
// production worker dispatch (`aiContext.interpret`), 4 warmups + 24 samples, p95 ≤ 1,000 ms.
// The journal is imported untimed through the legacy path, the one path that allows 2,000 lines
// (D649). No model call.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MasterDataService } from "@erp/core/application";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { importLegacyLines } from "../test/support/legacy-journal.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { COMPANY, INVOICE_DAY, RECORDED_AT, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";
import { machine } from "./trade-http.ts";

const BUDGET_MS = 1000;
const LINES = 2000;
const ACCOUNTS = Array.from({ length: 44 }, (_, index) => String(7001 + index));

/** Saves the 44 synthetic expense accounts the wide journal books to. */
async function saveAccounts(filename: string) {
  const store = createMasterDataStore({ filename });
  try {
    const master = new MasterDataService(store, () => RECORDED_AT);
    for (const code of ACCOUNTS)
      await master.saveAccount(
        COMPANY,
        {
          code,
          name: `Synthetic expense ${code}`,
          category: "EXPENSE",
          reportGroup: "otherExpense",
          purpose: "general",
          controlModule: null,
          normalSide: "DEBIT",
          contraOf: null,
          manualAllowed: true,
          active: true,
        },
        0,
      );
  } finally {
    await store.close();
  }
}

/** 1,000 balanced pairs of 1.00, each pair debiting one account and crediting the next. */
function wideLines() {
  return Array.from({ length: LINES }, (_, index) => {
    const debit = index % 2 === 0;
    const pair = Math.floor(index / 2);
    const account = ACCOUNTS[(pair + (debit ? 0 : 1)) % ACCOUNTS.length] as string;
    return { account, debit: debit ? "1.00" : "0", credit: debit ? "0" : "1.00" };
  });
}

async function measureContext(filename: string, journalId: string) {
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  const input = {
    company: COMPANY,
    month: INVOICE_DAY.slice(0, 7),
    scope: { kind: "journalEntry" as const, journalId },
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
      if (context.scope !== "journalEntry") throw new Error("not a journalEntry context");
      assert.equal(context.entry.lineCount, LINES, "every line counted");
      assert.equal(context.accounts.length, 40, "the first 40 accounts by code");
      assert.equal(context.omittedAccounts, ACCOUNTS.length - 40, "the rest reported");
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    return { ...summarize(rawMs), readWorkers: executor.readers };
  } finally {
    await executor.close();
  }
}

export async function aiInterpretJournalEntryBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-journal-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    await saveAccounts(filename);
    const journalId = await importLegacyLines(filename, INVOICE_DAY, wideLines(), {
      run: randomUUID(),
      entry: randomUUID(),
    });
    const context = await measureContext(filename, journalId);
    return {
      kind: "production-worker-ai-interpret-journal-entry-context-read",
      ledger: `D797 (FX-10a fixture + F4 100,000 USD AR items), one ${LINES}-line journal over ${ACCOUNTS.length} accounts`,
      warmups,
      samples,
      machine: machine(),
      context: { ...context, p95BudgetMs: BUDGET_MS },
      pass: context.p95Ms <= BUDGET_MS,
      note: "The AI-14 journalEntry context (per-account totals, first 40 by code, and the correction chain) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error("Usage: node packages/infra/bench/ai-interpret-journal-entry.ts OUTPUT.json");
  const result = await aiInterpretJournalEntryBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { p50Ms, p95Ms } = result.context;
  console.log(JSON.stringify({ output, p50Ms, p95Ms }));
  if (!result.pass) throw new Error(`AI-14 journalEntry context p95 ${p95Ms}ms > ${BUDGET_MS}ms`);
}
