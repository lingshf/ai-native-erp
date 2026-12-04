// AI-06 AC9 (D864 ⑥): Worker-boundary samples for the relative gate. Each source root runs in its own
// child process, so a base build's executor, core and storage graph is entirely its own. Only Node
// built-ins are imported statically; the executor comes from the root under test.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const warmups = 4;
export const samples = 24;
/** D864 ⑥: same month and an empty `side` on both sides; open-items is the first page of 100. */
export const MONTH = "2026-06";
const PAGE_LIMIT = 100;

type Read = () => Promise<unknown>;
export type Series = { rawMs: number[]; p50Ms: number; p95Ms: number };
export type WorkerReads = Record<string, Series>;

interface Services {
  tradeDocs: {
    report(company: string, query: { month: string; limit: number }): Promise<ReportPage>;
    reconciliation(company: string, month: string): Promise<{ rows: unknown[] }>;
  };
  aiContext: { interpret(input: unknown): Promise<{ scope: string }> };
}
interface ReportPage {
  items: unknown[];
}

export function summarize(rawMs: number[]): Series {
  const sorted = [...rawMs].sort((a, b) => a - b);
  const at = (fraction: number) => sorted[Math.ceil(sorted.length * fraction) - 1] ?? Number.NaN;
  return { rawMs, p50Ms: at(0.5), p95Ms: at(0.95) };
}

/** Interleaves the reads, one of each per iteration, so every series sees the same load. */
async function sampleInterleaved(reads: Record<string, Read>): Promise<WorkerReads> {
  const raw = Object.fromEntries(Object.keys(reads).map((name) => [name, [] as number[]]));
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    for (const [name, read] of Object.entries(reads)) {
      const started = performance.now();
      await read();
      const elapsed = performance.now() - started;
      if (iteration >= warmups) raw[name]?.push(elapsed);
    }
  }
  return Object.fromEntries(Object.entries(raw).map(([name, ms]) => [name, summarize(ms)]));
}

function reportReads(services: Services, company: string) {
  return {
    ageingReport: async () => {
      const page = await services.tradeDocs.report(company, { month: MONTH, limit: PAGE_LIMIT });
      assert.equal(page.items.length, PAGE_LIMIT, "open-items first page");
    },
    reconciliationReport: async () => {
      const result = await services.tradeDocs.reconciliation(company, MONTH);
      assert.ok(result.rows.length > 0, "reconciliation rows");
    },
  };
}

function contextReads(services: Services, company: string, itemId: string) {
  const interpret = (scope: Record<string, string>) => async () => {
    const input = { company, month: MONTH, scope, teaching: true, language: "zh" };
    const context = await services.aiContext.interpret(input);
    assert.equal(context.scope, scope.kind);
  };
  return {
    ageingContext: interpret({ kind: "ageing" }),
    reconciliationContext: interpret({ kind: "reconciliation" }),
    tradeItemContext: interpret({ kind: "tradeItem", itemId }),
  };
}

/**
 * Reports only for a pre-AI-06 base (no interpret scopes, so `itemId` is null); otherwise the same
 * reports interleaved with the three contexts, `tradeItem` on the invoice the driver posted.
 */
export async function measureWorkerReads(
  root: string,
  filename: string,
  company: string,
  itemId: string | null,
): Promise<WorkerReads> {
  const executorUrl = pathToFileURL(
    join(root, "packages", "infra", "src", "workers", "executor.ts"),
  );
  const { SqliteExecutor } = await import(executorUrl.href);
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  try {
    const services: Services = executor.services();
    const reports = reportReads(services, company);
    if (itemId === null) return await sampleInterleaved(reports);
    const contexts = contextReads(services, company, itemId);
    return await sampleInterleaved({
      ageingContext: contexts.ageingContext,
      ageingReport: reports.ageingReport,
      reconciliationContext: contexts.reconciliationContext,
      reconciliationReport: reports.reconciliationReport,
      tradeItemContext: contexts.tradeItemContext,
    });
  } finally {
    await executor.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [root, filename, company, output, itemId] = process.argv.slice(2);
  if (!root || !filename || !company || !output)
    throw new Error("Usage: ai-interpret-trade-reads.ts ROOT FIXTURE COMPANY OUTPUT.json [ITEM]");
  const reads = await measureWorkerReads(resolve(root), resolve(filename), company, itemId ?? null);
  await writeFile(output, `${JSON.stringify(reads)}\n`);
}
