// AI-06 AC9 (D864 ⑥): the ageing, reconciliation and tradeItem interpret contexts on the D797 ledger
// (FX-10a fixture plus F4's 100,000 USD AR items), relative to the report reads they explain.
// Both sides are measured at the production Worker boundary in child processes on one fixture: the
// unchanged base build first, then head, each with the contexts interleaved with the same reports (a
// base older than AI-06 has no contexts and runs the reports alone).
// Gates: head context and head report p95 ≤ base report p95 × 1.1 + 100 ms; tradeItem p95 ≤ 1,000 ms;
// and (D875 ⑥) each head context p95 ≤ the same base context p95 × 1.1 + 20 ms when base has it.
// The reports' HTTP boundary (PG-05) is recorded on head for information only. No model call.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { tradeReconciliationSchema, tradeReportSchema } from "@erp/core/contracts";
import {
  MONTH,
  type WorkerReads,
  samples,
  summarize,
  warmups,
} from "./ai-interpret-trade-reads.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { ledgerProbe } from "./fx-probe.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";
import { confirmSale, previewSale } from "./fx-sale.ts";
import { machine, startProduction } from "./trade-http.ts";

const run = promisify(execFile);
const headRoot = fileURLToPath(new URL("../../..", import.meta.url));
const readsScript = fileURLToPath(new URL("./ai-interpret-trade-reads.ts", import.meta.url));
const TRADE_ITEM_BUDGET_MS = 1000;
const CONTEXTS = ["ageingContext", "reconciliationContext", "tradeItemContext"];
const OPEN_ITEMS_PATH = `/api/v1/trade/reports/open-items?company=${COMPANY}&month=${MONTH}&limit=100`;
const RECONCILIATION_PATH = `/api/v1/trade/reports/reconciliation?company=${COMPANY}&month=${MONTH}`;

const revision = async (root: string) =>
  (await run("git", ["rev-parse", "HEAD"], { cwd: root })).stdout.trim();

/** AI-06 (#622) added the interpret scopes; a base without them can only measure the reports. */
const hasContexts = (root: string) =>
  existsSync(join(root, "packages/core/src/application/ai-interpret-scopes/ageing.ts"));

/** `itemId` null measures reports only (a pre-AI-06 base); otherwise contexts too. */
async function childReads(root: string, filename: string, itemId: string | null) {
  const output = `${filename}.${root === headRoot ? "head" : "base"}.json`;
  const args = [readsScript, root, filename, COMPANY, output, ...(itemId ? [itemId] : [])];
  await run(process.execPath, args, { cwd: root, maxBuffer: 16 * 1024 * 1024 });
  return JSON.parse(await readFile(output, "utf8")) as WorkerReads;
}

/**
 * The F4 items are seeded without trade documents, so none has a detail; one real 100-line USD
 * sale on F2's day gives `tradeItem` an invoice. Posted before either side runs, so both read it.
 */
async function postDetailInvoice(filename: string) {
  const server = await startProduction(filename);
  const probe = ledgerProbe(filename);
  try {
    return (await confirmSale(server, probe, await previewSale(server))).documentId;
  } finally {
    probe.close();
    await server.close();
  }
}

/** PG-05: hot loopback, the whole body read and parsed with the client schema. Not a gate. */
async function httpBoundary(filename: string) {
  const server = await startProduction(filename);
  try {
    const openItems: number[] = [];
    const reconciliation: number[] = [];
    for (let iteration = 0; iteration < warmups + samples; iteration++) {
      const page = await server.http(OPEN_ITEMS_PATH, tradeReportSchema);
      const rows = await server.http(RECONCILIATION_PATH, tradeReconciliationSchema);
      if (iteration < warmups) continue;
      openItems.push(page.ms);
      reconciliation.push(rows.ms);
    }
    return { openItems: summarize(openItems), reconciliation: summarize(reconciliation) };
  } finally {
    await server.close();
  }
}

function gate(head: WorkerReads, base: WorkerReads | null) {
  const p95 = (reads: WorkerReads, name: string) => reads[name]?.p95Ms ?? Number.NaN;
  const checks = [
    {
      name: "tradeItemContext",
      p95Ms: p95(head, "tradeItemContext"),
      limitMs: TRADE_ITEM_BUDGET_MS,
    },
  ];
  for (const kind of ["ageing", "reconciliation"]) {
    if (!base) break;
    const limitMs = p95(base, `${kind}Report`) * 1.1 + 100;
    checks.push({ name: `${kind}Context`, p95Ms: p95(head, `${kind}Context`), limitMs });
    checks.push({ name: `${kind}Report`, p95Ms: p95(head, `${kind}Report`), limitMs });
  }
  for (const name of CONTEXTS) {
    if (!base?.[name]) continue;
    const limitMs = p95(base, name) * 1.1 + 20;
    checks.push({ name: `${name}VsBase`, p95Ms: p95(head, name), limitMs });
  }
  return checks.map((check) => ({ ...check, pass: check.p95Ms <= check.limitMs }));
}

function rawP95s(head: WorkerReads, base: WorkerReads | null) {
  return {
    ...Object.fromEntries(
      ["ageing", "reconciliation"].map((kind) => [
        kind,
        {
          baseReport: base?.[`${kind}Report`]?.p95Ms ?? null,
          headReport: head[`${kind}Report`]?.p95Ms,
          baseContext: base?.[`${kind}Context`]?.p95Ms ?? null,
          headContext: head[`${kind}Context`]?.p95Ms,
        },
      ]),
    ),
    tradeItem: {
      baseContext: base?.tradeItemContext?.p95Ms ?? null,
      headContext: head.tradeItemContext?.p95Ms,
    },
  };
}

/** `ERP_BENCH_FIXTURE` reuses a pristine generated copy, as `reports.ts` does. */
async function prepareFixture(filename: string) {
  const pristine = process.env.ERP_BENCH_FIXTURE;
  if (pristine) return await copyFile(resolve(pristine), filename);
  await generateFxFixture(filename);
  await seedFxRevaluation(filename);
}

export async function aiInterpretTradeBenchmark(baseRoot: string | null) {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-trade-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await prepareFixture(filename);
    const itemId = await postDetailInvoice(filename);
    const base = baseRoot
      ? await childReads(baseRoot, filename, hasContexts(baseRoot) ? itemId : null)
      : null;
    const head = await childReads(headRoot, filename, itemId);
    const http = await httpBoundary(filename);
    const checks = gate(head, base);
    return {
      kind: "production-worker-ai-interpret-trade-contexts-relative",
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items)",
      scope: { company: COMPANY, month: MONTH, side: "(empty, both sides)", openItemsLimit: 100 },
      warmups,
      samples,
      revisions: {
        head: await revision(headRoot),
        base: baseRoot ? await revision(baseRoot) : null,
      },
      machine: machine(),
      rawP95Ms: rawP95s(head, base),
      gate: base ? checks : [...checks, { name: "relative", skipped: "no base build given" }],
      pass: checks.every((check) => check.pass),
      workerBoundary: { base, head },
      httpBoundaryInformational: http,
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const output = process.argv[2];
  if (!output)
    throw new Error("Usage: node packages/infra/bench/ai-interpret-trade.ts OUTPUT.json");
  const baseRoot = process.env.ERP_BENCH_BASE_ROOT
    ? resolve(process.env.ERP_BENCH_BASE_ROOT)
    : null;
  const result = await aiInterpretTradeBenchmark(baseRoot);
  const expectedBase = process.env.ERP_BENCH_BASELINE_SHA;
  if (expectedBase) assert.equal(result.revisions.base, expectedBase, "base build revision");
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify({ output, rawP95Ms: result.rawP95Ms, gate: result.gate }));
  if (!result.pass) throw new Error("AI-06 interpret context benchmark gate failed");
}
