// FAMA-06 (D862): hot-read p95 of the two management-accounting segment endpoints at the PG-05
// public boundary (loopback HTTP, full body read and client contract parse), 4 warmups + 24
// samples each. Ledger: D797 (FX-10a fixture + F4's 100,000 USD AR items, 1,000,000 lines) with
// DEPT grown to 50 values through the public dimension API. Month: 2026-12, the heaviest
// income-statement month (113,339 revenue and expense lines). Budgets (FAMA §FAMA-06):
// GET /api/v1/ma/segments p95 ≤ 1,000 ms; POST /api/v1/ma/allocation (one source, 49 targets)
// p95 ≤ 200 ms.
//   node packages/infra/bench/ma-segments.ts OUTPUT.json [EXISTING-D797-LEDGER.sqlite]
// The optional ledger (a file this bench or the probe generated) is copied, never written.
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { cpus, release, tmpdir } from "node:os";
import { join } from "node:path";
import { journalDraftSchema } from "@erp/core/contracts/journals";
import { segmentsSchema } from "@erp/core/contracts/management-segments";
import { createApi } from "../src/http/index.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";

const warmups = 4;
const samples = 24;
const month = "2026-12";
const dimension = "DEPT";
const account = "5000";
const source = "A";
/** The fixture's A and B plus 48 more, so the column set is exactly 50 values. */
const values = [
  "A",
  "B",
  ...Array.from({ length: 48 }, (_, index) => `V${String(index + 1).padStart(2, "0")}`),
];
const targets = values
  .filter((value) => value !== source)
  .map((value, index) => ({ value, driver: String(index + 1) }));

async function sample<T>(read: () => Promise<T>, check: (value: T) => void, budgetMs: number) {
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    const value = await read();
    const elapsed = performance.now() - started;
    check(value);
    if (iteration >= warmups) rawMs.push(Number(elapsed.toFixed(2)));
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const at = (fraction: number) => sorted[Math.ceil(samples * fraction) - 1] ?? Number.NaN;
  const p95Ms = at(0.95);
  return { warmups, samples, p50Ms: at(0.5), p95Ms, budgetMs, pass: p95Ms <= budgetMs, rawMs };
}

async function request(base: string, path: string, body?: unknown) {
  const response = await fetch(`${base}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json" },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Segments benchmark ${path} HTTP ${response.status}: ${text}`);
  return JSON.parse(text) as unknown;
}

/** The 48 extra DEPT values, saved like a user would, valid through the measured month end. */
async function addValues(base: string) {
  for (const code of values.slice(2))
    await request(base, "/api/v1/dimensions", {
      company: COMPANY,
      config: {
        kind: "value",
        dimension,
        code,
        name: `Department ${code}`,
        revision: 0,
        active: true,
        from: "2025-01-01",
        to: "2026-12-31",
      },
    });
}

async function readSegments(base: string) {
  const query = new URLSearchParams({ company: COMPANY, month, dimension });
  const parsed = segmentsSchema.safeParse(await request(base, `/api/v1/ma/segments?${query}`));
  if (!parsed.success) throw new Error("Invalid segments benchmark response contract");
  return parsed.data;
}

async function proposeAllocation(base: string) {
  const body = { company: COMPANY, month, account, dimension, source, targets, language: "zh" };
  const parsed = journalDraftSchema.safeParse(await request(base, "/api/v1/ma/allocation", body));
  if (!parsed.success) throw new Error("Invalid allocation benchmark response contract");
  return parsed.data;
}

async function prepareLedger(filename: string, existing: string | undefined) {
  const started = performance.now();
  if (existing) await copyFile(existing, filename);
  else {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
  }
  return { reused: existing !== undefined, prepareMs: Math.round(performance.now() - started) };
}

export async function segmentsBenchmark(existing?: string) {
  const directory = await mkdtemp(join(tmpdir(), "erp-ma-segments-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  let api: Awaited<ReturnType<typeof createApi>> | undefined;
  try {
    const ledger = await prepareLedger(filename, existing);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    api = await createApi({
      environment: { ERP_PORT: "0" },
      allowPortZero: true,
      ...executor.services(),
    });
    const base = await api.listen();
    await addValues(base);
    const first = await readSegments(base);
    if (first.columns.length !== values.length)
      throw new Error(`Segments benchmark expected 50 columns, got ${first.columns.length}`);
    const segments = await sample(
      () => readSegments(base),
      (value) => {
        if (JSON.stringify(value) !== JSON.stringify(first))
          throw new Error("Segments benchmark returned a different report");
      },
      1_000,
    );
    const draft = await proposeAllocation(base);
    if (draft.lines.length !== targets.length + 1)
      throw new Error(`Allocation benchmark expected 50 lines, got ${draft.lines.length}`);
    const allocation = await sample(
      () => proposeAllocation(base),
      (value) => {
        if (JSON.stringify(value.lines) !== JSON.stringify(draft.lines))
          throw new Error("Segments benchmark returned a different allocation");
      },
      200,
    );
    return {
      kind: "loopback-http",
      node: process.version,
      platform: process.platform,
      release: release(),
      cpu: cpus()[0]?.model,
      ledger: { name: "D797 (FX-10a fixture + F4 100,000 USD AR items)", ...ledger },
      month,
      dimension,
      columns: first.columns.length,
      total: first.total,
      readWorkers: executor.readers,
      segments: { route: "GET /api/v1/ma/segments", ...segments },
      allocation: {
        route: "POST /api/v1/ma/allocation",
        account,
        source,
        targets: targets.length,
        sourceCredit: draft.lines.at(-1)?.credit,
        ...allocation,
      },
      note: "Hot loopback HTTP timed from request through full body read and client contract parse (PG-05). Movements in the measured month carry DEPT A or B; the other 48 values are active columns with no movement. Nothing is written by either endpoint.",
    };
  } finally {
    try {
      await api?.close();
    } finally {
      await executor?.close();
      await rm(directory, { recursive: true, force: true });
    }
  }
}

if (import.meta.main) {
  const [output, existing] = process.argv.slice(2);
  if (!output)
    throw new Error("Usage: node packages/infra/bench/ma-segments.ts OUTPUT.json [LEDGER]");
  const result = await segmentsBenchmark(existing);
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const brief = <T extends { rawMs: number[] }>({ rawMs: _, ...rest }: T) => rest;
  const { segments, allocation, ...summary } = result;
  console.log(
    JSON.stringify({
      output,
      ...summary,
      segments: brief(segments),
      allocation: brief(allocation),
    }),
  );
  if (!segments.pass || !allocation.pass) process.exitCode = 1;
}
