// FG27-A acceptance 11 (D1185): GET /api/v1/cash-forecast p95 on 10,000 open items and 50 cash
// accounts, loopback HTTP through body read and contract parse; budget p95 ≤ 500 ms.
//   node packages/infra/bench/cash-forecast.ts [OUTPUT.json]
// Ledger (deterministic): company AI from the FG27 test fixture, 50 cash accounts (1000 plus
// 1001..1049) each debited once on 2026-02-01, and 10,000 invoices through the public preview
// and confirm API — AR for even n (C1, or C5 every fifth), AP for odd n (V1) — dated
// 2026-02-01 + (n % 28) days, so every item is open at the 2026-02-28 cut-off of month 2026-03.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { cpus, release } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JournalService } from "@erp/core/application";
import { cashForecastResultSchema } from "@erp/core/contracts/cash-forecast";
import { journalTools } from "../src/storage/journals.ts";
import { aiHttpFixture } from "../test/support/ai-http.ts";
import { seedTrade, tradeCompany } from "../test/support/ai-interpret-trade.ts";
import { forecastQuery, postInvoice } from "../test/support/cash-forecast-fixture.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
const items = Number(process.env.FG27_BENCH_ITEMS ?? 10_000);
const cashAccounts = 50;
const warmups = 5;
const samples = 40;
const budgetMs = 500;
const noPort = {
  async complete() {
    throw new Error("no model call expected");
  },
} as never;

async function addCashAccounts(fixture: Fixture) {
  const {
    revision: _revision,
    builtin: _builtin,
    ...cash
  } = await fixture.master.account(tradeCompany, "1000");
  const codes = ["1000"];
  for (let index = 1; index < cashAccounts; index++) {
    const code = String(1000 + index);
    await fixture.master.saveAccount(tradeCompany, { ...cash, code, name: `Cash ${code}` }, 0);
    codes.push(code);
  }
  return codes;
}

/** One journal debiting every cash account 1,000.00 against revenue 4000. */
async function postOpeningCash(fixture: Fixture, codes: readonly string[]) {
  const journals = new JournalService(fixture.store, journalTools);
  const leg = (account: string, debit: string, credit: string) => ({
    ...{ account, debit, credit },
    ...{ dimensions: {}, suspense: null },
  });
  const total = (codes.length * 1000).toFixed(2);
  const saved = await journals.save(tradeCompany, {
    ...{ id: randomUUID(), revision: 0, sourceRef: "FICTIONAL-FG27-BENCH", date: "2026-02-01" },
    ...{ memo: "FG27 bench cash", kind: "normal", operation: "journal", originalId: null },
    headerDimensions: {},
    lines: [...codes.map((code) => leg(code, "1000.00", "")), leg("4000", "", total)],
  } as never);
  const preview = await journals.preview(tradeCompany, saved);
  await journals.confirm({
    ...{ company: tradeCompany, draftId: saved.id, revision: saved.revision },
    ...{ fingerprint: preview.fingerprint, idempotencyKey: randomUUID(), confirmation: "POST" },
  });
}

function invoiceOf(n: number) {
  const side = n % 2 ? "AP" : "AR";
  const party = side === "AP" ? "V1" : n % 5 === 0 ? "C5" : "C1";
  const day = String(1 + (n % 28)).padStart(2, "0");
  return { side, party, date: `2026-02-${day}`, amount: `${100 + (n % 900)}.00` } as const;
}

/** Sequential: the single SQLite writer answers concurrent posts with a retryable 503. */
async function postInvoices(fixture: Fixture) {
  for (let n = 0; n < items; n++) {
    const { side, party, date, amount } = invoiceOf(n);
    await postInvoice(fixture, side, party, date, [amount]);
  }
}

async function measure(fixture: Fixture) {
  const url = `${fixture.base}/api/v1/cash-forecast?${forecastQuery({ weeks: "13" })}`;
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    const response = await fetch(url);
    const body = cashForecastResultSchema.parse(await response.json());
    const ms = performance.now() - started;
    assert.equal(response.status, 200);
    assert.equal(body.weeks.length, 13);
    if (iteration >= warmups) rawMs.push(Number(ms.toFixed(2)));
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const at = (fraction: number) => sorted[Math.ceil(sorted.length * fraction) - 1] as number;
  return { p50Ms: at(0.5), p95Ms: at(0.95), maxMs: sorted.at(-1) as number, rawMs };
}

export async function cashForecastBenchmark() {
  const fixture = await aiHttpFixture(noPort, "demo");
  try {
    await seedTrade(fixture);
    await postOpeningCash(fixture, await addCashAccounts(fixture));
    const seeding = performance.now();
    await postInvoices(fixture);
    const seedMs = Math.round(performance.now() - seeding);
    const timing = await measure(fixture);
    const machine = { platform: process.platform, release: release(), cpu: cpus()[0]?.model };
    const shape = { items, cashAccounts, weeks: 13, month: "2026-03" };
    return { ...shape, seedMs, machine, budgetMs, ...timing, pass: timing.p95Ms <= budgetMs };
  } finally {
    await fixture.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await cashForecastBenchmark();
  const { rawMs: _raw, ...brief } = result;
  if (process.argv[2]) await writeFile(process.argv[2], `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(brief));
  if (!result.pass) throw new Error("FG27-A cash forecast benchmark gate failed");
}
