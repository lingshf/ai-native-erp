// FAMA-07 (D863): hot p95 of POST /api/v1/ma/variance with the seven accounts on the D797 ledger
// (FX-10a fixture), so the candidate goes through the full journal preview (accounts, period,
// dimensions, totals) in the endpoint's one read. Standalone evidence (not in the PR suite):
//   node packages/infra/bench/ma-variance.ts [EXISTING-FX-LEDGER.sqlite]
// The optional ledger (one generateFxFixture wrote) is copied, never written.
// Budget (FAMA §FAMA-07): p95 <= 50 ms over loopback HTTP, 10 warmups + 60 samples. Until
// PERF-SCHEMA (D868) lands, every store read pays ~55 ms re-checking the migration files.
import assert from "node:assert/strict";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { cpus, release, tmpdir } from "node:os";
import { join } from "node:path";
import { varianceResultSchema } from "@erp/core/contracts/variance";
import { ma2StandardCost } from "@erp/core/textbook";
import { createApi } from "../src/http/index.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { COMPANY, INVOICE_DAY, generateFxFixture } from "./fx-fixture.ts";

const warmups = 10;
const samples = 60;
const budgetMs = 50;
type Account = [code: string, category: string, reportGroup: string, normalSide: string];
const accounts: Record<string, Account> = {
  productionCost: ["1495", "ASSET", "inventory", "DEBIT"],
  materials: ["1496", "ASSET", "inventory", "DEBIT"],
  wages: ["2281", "LIABILITY", "otherLiabilities", "CREDIT"],
  materialsPrice: ["5481", "EXPENSE", "costOfSales", "DEBIT"],
  materialsQuantity: ["5482", "EXPENSE", "costOfSales", "DEBIT"],
  labourRate: ["5483", "EXPENSE", "costOfSales", "DEBIT"],
  labourEfficiency: ["5484", "EXPENSE", "costOfSales", "DEBIT"],
};

async function post(origin: string, path: string, body: object) {
  const response = await fetch(`${origin}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.ok(response.status < 300, `${path}: ${await response.clone().text()}`);
  return await response.json();
}

/** Adds the seven accounts through the public API and measures the endpoint with them. */
async function run(origin: string) {
  for (const [role, [code, category, reportGroup, normalSide]] of Object.entries(accounts))
    await post(origin, "/api/v1/accounts", {
      ...{ company: COMPANY, revision: 0, code, name: `Variance ${role}`, category, reportGroup },
      ...{ normalSide, purpose: "general", controlModule: null, contraOf: null },
      ...{ manualAllowed: true, active: true },
    });
  const request = {
    company: COMPANY,
    date: INVOICE_DAY,
    inputs: ma2StandardCost.inputs,
    accounts: Object.fromEntries(Object.entries(accounts).map(([role, [code]]) => [role, code])),
  };
  const rawMs: number[] = [];
  for (let index = 0; index < warmups + samples; index++) {
    const started = performance.now();
    const result = varianceResultSchema.parse(await post(origin, "/api/v1/ma/variance", request));
    if (index >= warmups) rawMs.push(performance.now() - started);
    assert.equal(result.candidate?.lines.length, 7);
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const at = (fraction: number) =>
    Number((sorted[Math.ceil(samples * fraction) - 1] ?? NaN).toFixed(2));
  return {
    warmups,
    samples,
    p50Ms: at(0.5),
    p95Ms: at(0.95),
    budgetMs,
    pass: at(0.95) <= budgetMs,
  };
}

export async function maVarianceBenchmark(existing?: string) {
  const directory = await mkdtemp(join(tmpdir(), "erp-ma-variance-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  let api: Awaited<ReturnType<typeof createApi>> | undefined;
  try {
    if (existing) await copyFile(existing, filename);
    else await generateFxFixture(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    api = await createApi({
      environment: { ERP_PORT: "0" },
      allowPortZero: true,
      ...executor.services(),
      logError: () => undefined,
    });
    const result = await run(new URL(await api.listen()).origin);
    const environment = { node: process.version, platform: process.platform, release: release() };
    return { kind: "loopback-http-ma-variance", ...environment, cpu: cpus()[0]?.model, result };
  } finally {
    await api?.close();
    await executor?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
if (import.meta.main) {
  const output = await maVarianceBenchmark(process.argv[2]);
  console.log(JSON.stringify(output));
  if (!output.result.pass) process.exitCode = 1;
}
