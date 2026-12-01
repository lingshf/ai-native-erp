// TAX-05 (tax design §8, D722, TAX-AC-20): monthly tax settlement through production HTTP on
// the million-line trade fixture. T4, T5 and T6 have budgets; T1–T3b are recorded with none.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  taxEventPageSchema,
  taxPositionSchema,
  taxReconciliationSchema,
} from "@erp/core/contracts";
import { BASELINE_PAYABLE_MINOR, COMPANY, generateTaxFixture, taxLoad } from "./tax-fixture.ts";
import {
  POSITION_PATH,
  TAX_BASE,
  ledgerProbe,
  measurePayments,
  measureStatements,
  settleBaseline,
  taxActions,
} from "./tax-scenarios.ts";
import { machine, samples, startProduction, summarizeTradeSamples, warmups } from "./trade-http.ts";

/** Product guidelines :39-40: hot reads and ≤ 100-line posting. */
const READ_BUDGET_MS = 1_000;
const POSTING_BUDGET_MS = 2_000;
const EVENTS_PATH = `${TAX_BASE}/events?company=${COMPANY}`;
const RECONCILIATION_PATH = `${TAX_BASE}/reconciliation?company=${COMPANY}`;
/** T1, T2, T3a, T3b, T4, T5 and the two T6 steps. */
const SCENARIO_COUNT = 8;
const output = resolve("artifacts", "ci", "tax");

export type Server = Awaited<ReturnType<typeof startProduction>>;
export interface Sample {
  readonly ms: number;
  readonly bytes: number;
}
export type Scenario = Omit<ReturnType<typeof summarizeTradeSamples>, "budgetMs"> & {
  readonly name: string;
  readonly path: string;
  readonly budgetMs: number | null;
  readonly responseBytes: number[];
  /** How the ledger is put back between samples. */
  readonly reset: string;
};
export type Measure = typeof measure;

/** Percentiles of the samples; with no budget the numbers are recorded and nothing is gated. */
function summarize(rawMs: readonly number[], budgetMs: number | null) {
  if (budgetMs !== null) return summarizeTradeSamples(rawMs, budgetMs);
  const stats = summarizeTradeSamples(rawMs, Number.MAX_SAFE_INTEGER);
  return { ...stats, budgetMs: null, pass: true, d18: false };
}

/** Warm-up runs are discarded; each sample is one complete request with its assertions. */
export async function measure(
  name: string,
  path: string,
  budgetMs: number | null,
  run: () => Promise<Sample>,
  reset: string,
): Promise<Scenario> {
  const rawMs: number[] = [],
    responseBytes: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const sample = await run();
    if (iteration < warmups) continue;
    rawMs.push(sample.ms);
    responseBytes.push(sample.bytes);
  }
  const summary = summarize(rawMs, budgetMs);
  console.info(JSON.stringify({ name, ...summary, reset }));
  return { name, path, ...summary, responseBytes, reset };
}

/** T4 page head (position and the first 100 events, timed together) and T5 reconciliation. */
async function measureReads(server: Server) {
  const reset = "none: reads write nothing";
  const pageHead = async () => {
    const position = await server.http(POSITION_PATH, taxPositionSchema);
    const events = await server.http(EVENTS_PATH, taxEventPageSchema);
    assert.equal(position.value.payableMinor, BASELINE_PAYABLE_MINOR);
    assert.equal(events.value.items.length, 100);
    assert.ok(events.value.nextCursor);
    return { ms: position.ms + events.ms, bytes: position.bytes + events.bytes };
  };
  const reconciliation = async () => {
    const result = await server.http(RECONCILIATION_PATH, taxReconciliationSchema);
    const { accounts, positionHolds, balanced } = result.value;
    assert.deepEqual(
      accounts.filter((account) => account.differenceMinor !== 0),
      [],
    );
    assert.ok(positionHolds && balanced);
    return result;
  };
  return [
    await measure(
      "T4-page-head-read",
      `${POSITION_PATH} + ${EVENTS_PATH}`,
      READ_BUDGET_MS,
      pageHead,
      reset,
    ),
    await measure(
      "T5-reconciliation-read",
      RECONCILIATION_PATH,
      READ_BUDGET_MS,
      reconciliation,
      reset,
    ),
  ];
}

/** T1–T3b on the untouched details first; the T6 baseline then gives T4–T6 a payable and a history. */
async function runScenarios(filename: string) {
  const server = await startProduction(filename);
  const probe = ledgerProbe(filename);
  try {
    const actions = taxActions(server, probe);
    const statements = await measureStatements(actions, measure);
    const baseline = await settleBaseline(actions);
    const reads = await measureReads(server);
    const payments = await measurePayments(actions, measure, POSTING_BUDGET_MS);
    return { baseline, scenarios: [...statements, ...reads, ...payments] };
  } finally {
    probe.close();
    await server.close();
  }
}

export async function runTaxBenchmark() {
  await mkdir(dirname(output), { recursive: true });
  // Repo-local, uniquely owned new fixture only; no path or env override can target a user ledger.
  const directory = await mkdtemp(join(dirname(output), "tax-fixtures-"));
  const filename = join(directory, "tax.sqlite");
  const startedAt = new Date().toISOString();
  let result: Awaited<ReturnType<typeof runScenarios>> | undefined;
  let fixture: Awaited<ReturnType<typeof generateTaxFixture>> | undefined;
  try {
    fixture = await generateTaxFixture(filename);
    await writeFile(
      `${output}-fixture.json`,
      JSON.stringify({ ...fixture, bytes: (await stat(filename)).size }, null, 2),
    );
    console.info("TAX-05: verified fixture shape; starting the production HTTP scenarios");
    result = await runScenarios(filename);
  } finally {
    const scenarios = result?.scenarios ?? [];
    const pass =
      scenarios.length === SCENARIO_COUNT && scenarios.every((scenario) => scenario.pass);
    await writeFile(
      `${output}.json`,
      JSON.stringify(
        {
          benchmark: "TAX-05 production HTTP monthly tax settlement (TAX-AC-20)",
          startedAt,
          endedAt: new Date().toISOString(),
          environment: machine(),
          load: taxLoad,
          warmups,
          samples,
          fixture: fixture?.tax,
          baseline: result?.baseline,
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
  await runTaxBenchmark();
