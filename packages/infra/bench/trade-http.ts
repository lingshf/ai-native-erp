import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { copyFile, mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { Agent, request } from "node:http";
import { createServer } from "node:net";
import { availableParallelism, cpus, freemem, hostname, loadavg, release, totalmem } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import {
  healthSchema,
  openItemPageSchema,
  tradeInvoicePreviewSchema,
  tradeInvoiceReceiptSchema,
  tradeOrderSchema,
  tradeReconciliationSchema,
  tradeReportSchema,
} from "@erp/core/contracts";
import type { TradeInvoiceCommand, TradeOrderCommand, TradeReport } from "@erp/core/domain";
import {
  assertTradeFixture,
  generateTradeFixture,
  partyCode,
  siteCode,
  tradeLoad,
} from "./trade-fixture.ts";
import {
  addTradeHistory,
  assertTradeHistory,
  tradeHistoryLoad,
  type TradeHistoryExpected,
} from "./trade-history.ts";

export const warmups = 4;
export const samples = 24;
const repeats = 3;
const concurrentReports = 3;
const output = resolve("artifacts", "ci", "trade");
const root = fileURLToPath(new URL("../../..", import.meta.url));

export async function measureTradeResponse<T>(
  read: () => Promise<string>,
  contract: { parse(value: unknown): T },
  now: () => number = () => performance.now(),
) {
  const started = now();
  const data = await read();
  const value = contract.parse(JSON.parse(data));
  const ms = now() - started;
  return { value, ms, bytes: Buffer.byteLength(data) };
}

export function summarizeTradeSamples(rawMs: readonly number[], budgetMs: number) {
  assert.ok(rawMs.length >= samples, "At least 24 samples are required");
  assert.ok(rawMs.every((value) => Number.isFinite(value) && value >= 0));
  assert.ok(Number.isFinite(budgetMs) && budgetMs > 0);
  const sorted = [...rawMs].sort((a, b) => a - b);
  const percentile = (fraction: number) => sorted[Math.ceil(sorted.length * fraction) - 1];
  const p95Ms = percentile(0.95);
  return {
    rawMs: [...rawMs],
    samples: rawMs.length,
    warmups,
    p50Ms: percentile(0.5),
    p95Ms,
    p99Ms: percentile(0.99),
    budgetMs,
    pass: p95Ms <= budgetMs,
    d18: p95Ms > budgetMs * 0.8,
  };
}

export function machine() {
  return {
    hostname: hostname(),
    node: process.version,
    v8: process.versions.v8,
    platform: process.platform,
    release: release(),
    arch: process.arch,
    cpu: cpus()[0]?.model,
    logicalCpus: cpus().length,
    parallelism: availableParallelism(),
    totalMemoryBytes: totalmem(),
    freeMemoryBytes: freemem(),
    loadAverage: loadavg(),
    loadAverageSupported: process.platform !== "win32",
  };
}

async function unusedPort() {
  const socket = createServer();
  await new Promise<void>((done, reject) => {
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", done);
  });
  const address = socket.address();
  assert.ok(address && typeof address !== "string" && address.port !== 4173);
  const port = address.port;
  await new Promise<void>((done, reject) =>
    socket.close((error) => (error ? reject(error) : done())),
  );
  return port;
}

async function stopChild(child: ChildProcess) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise<void>((done) => child.once("exit", () => done()));
  child.kill("SIGTERM");
  const deadline = sleep(10_000, "timeout", { ref: false });
  if ((await Promise.race([exited, deadline])) === "timeout") {
    child.kill("SIGKILL");
    await exited;
  }
}

export async function startProduction(filename: string) {
  const port = await unusedPort();
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [join(root, "packages", "infra", "src", "main.ts")], {
    cwd: root,
    env: {
      ...process.env,
      ERP_PROFILE: "local",
      ERP_HOST: "127.0.0.1",
      ERP_PORT: String(port),
      ERP_SQLITE_FILE: filename,
      // Pin the production default explicitly across all three repetitions.
      ERP_SQLITE_READERS: String(Math.max(2, Math.min(3, availableParallelism() - 1))),
      AI_MODEL: "",
      AI_PROVIDER: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  let spawnError: Error | undefined;
  child.once("error", (error) => {
    spawnError = error;
  });
  child.stdout?.on("data", (chunk) => {
    log = `${log}${String(chunk)}`.slice(-16_384);
  });
  child.stderr?.on("data", (chunk) => {
    log = `${log}${String(chunk)}`.slice(-16_384);
  });
  const agent = new Agent({ keepAlive: true, maxSockets: 1 });
  // Concurrent report clients each get their own keep-alive connection.
  const concurrent = new Agent({
    keepAlive: true,
    maxSockets: concurrentReports,
  });
  /** `expectedStatus` names the one success status where a route answers a POST with 200. */
  async function http<T>(
    path: string,
    contract: { parse(value: unknown): T },
    body?: unknown,
    via: Agent = agent,
    expectedStatus?: number,
  ) {
    const text = body === undefined ? undefined : JSON.stringify(body);
    return measureTradeResponse(
      () =>
        new Promise<string>((done, reject) => {
          const req = request(
            `${origin}${path}`,
            {
              method: body === undefined ? "GET" : "POST",
              agent: via,
              headers: {
                origin,
                ...(text === undefined
                  ? {}
                  : {
                      "content-type": "application/json",
                      "content-length": Buffer.byteLength(text),
                    }),
              },
            },
            (response) => {
              let value = "";
              response.setEncoding("utf8");
              response.on("data", (chunk) => {
                value += chunk;
              });
              response.once("error", reject);
              response.once("end", () => {
                if (
                  response.statusCode !== (expectedStatus ?? (body === undefined ? 200 : 201)) &&
                  !(path.endsWith("/preview") && response.statusCode === 200)
                ) {
                  reject(new Error(`HTTP ${response.statusCode} ${path}: ${value}`));
                } else done(value);
              });
            },
          );
          req.setTimeout(60_000, () => req.destroy(new Error(`HTTP timeout: ${path}`)));
          req.once("error", reject);
          req.end(text);
        }),
      contract,
    );
  }
  try {
    const deadline = performance.now() + 60_000;
    while (true) {
      if (spawnError) throw spawnError;
      if (child.exitCode !== null || child.signalCode !== null)
        throw new Error(`Production main.ts exited before readiness: ${log}`);
      try {
        await http("/api/v1/health", healthSchema);
        break;
      } catch {
        if (performance.now() > deadline) throw new Error(`Production startup timeout: ${log}`);
        await sleep(100);
      }
    }
    return {
      http,
      concurrent,
      port,
      pid: child.pid,
      close: async () => {
        agent.destroy();
        concurrent.destroy();
        await stopChild(child);
      },
    };
  } catch (error) {
    agent.destroy();
    concurrent.destroy();
    await stopChild(child);
    throw error;
  }
}

function invoice(side: "AP" | "AR", orderId: string): TradeInvoiceCommand {
  return {
    company: "DEFAULT",
    documentId: randomUUID(),
    side,
    party: partyCode(side === "AP" ? 0 : 1),
    externalInvoice: `BENCH-${randomUUID()}`,
    currency: "CNY",
    accountingDate: "2026-06-20",
    documentDate: "2026-06-20",
    taxDate: "2026-06-20",
    orderId: side === "AP" ? orderId : null,
    priceIncludesTax: false,
    rounding: "document",
    headerDimensions: {},
    matchingException: null,
    lines: Array.from({ length: tradeLoad.invoiceLines }, (_, index) => ({
      lineId: `L${index}`,
      product: side,
      taxCode: "VAT",
      quantity: "1",
      unitPrice: "10.99",
      discountPercent: "2",
      taxableCharge: "0.03",
      orderLineId: side === "AP" ? `L${index}` : null,
      dimensions: {
        DEPT: index % 2 ? "A" : "B",
        COST: "A",
        SITE: siteCode(index),
      },
    })),
  };
}

function assertReport(
  report: TradeReport,
  basis: TradeReport["basis"],
  expected: { invoiceGrossMinor: number; advanceGrossMinor: number },
) {
  assert.equal(report.items.length, 100);
  assert.ok(report.nextCursor);
  assert.equal(report.basis, basis);
  assert.equal(report.totals.length, 1);
  const [aged] = report.totals;
  assert.ok(aged);
  assert.equal(aged.currency, "CNY");
  assert.equal(aged.invoiceGrossMinor, expected.invoiceGrossMinor);
  assert.equal(aged.advanceGrossMinor, expected.advanceGrossMinor);
  assert.equal(aged.creditGrossMinor, 0);
  assert.equal(
    aged.notDue + aged.overdue1_30 + aged.overdue31_60 + aged.overdue61_90 + aged.overdue91Plus,
    aged.invoiceGrossMinor,
  );
}

async function runOnce(filename: string, run: number, history: TradeHistoryExpected) {
  const before = machine();
  const initialShape = assertTradeFixture(filename, 0, 0, history.fixtureShape);
  const server = await startProduction(filename);
  const scenarios: Array<
    ReturnType<typeof summarizeTradeSamples> & {
      name: string;
      path: string;
      responseBytes: number[];
    }
  > = [];
  let postedGlLines = 0;
  try {
    const orderId = `BENCH-PO-${run}`;
    const example = invoice("AP", orderId);
    const order: TradeOrderCommand = {
      company: "DEFAULT",
      orderId,
      side: "AP",
      party: example.party,
      currency: "CNY",
      orderDate: "2026-01-01",
      priceIncludesTax: false,
      rounding: "document",
      lines: example.lines.map(
        ({ lineId, product, taxCode, unitPrice, discountPercent, taxableCharge }) => ({
          lineId,
          product,
          taxCode: taxCode ?? "VAT",
          quantity: "100000",
          unitPrice,
          discountPercent,
          taxableCharge,
        }),
      ),
    };
    await server.http("/api/v1/trade/orders", tradeOrderSchema, order);
    const reads = [
      {
        name: "open-items-first-100",
        path: "/api/v1/trade/open-items?company=DEFAULT&limit=100&status=open",
      },
      {
        name: "aging-current-100",
        path: "/api/v1/trade/reports/open-items?company=DEFAULT&limit=100",
      },
      {
        name: "historical-balances-2026-06",
        path: "/api/v1/trade/reports/open-items?company=DEFAULT&month=2026-06&limit=100",
      },
    ];
    for (const scenario of reads) {
      const raw: number[] = [],
        responseBytes: number[] = [];
      for (let index = 0; index < warmups + samples; index++) {
        const result =
          scenario.name === "open-items-first-100"
            ? await server.http(scenario.path, openItemPageSchema)
            : await server.http(scenario.path, tradeReportSchema);
        if (!("basis" in result.value)) {
          const page = result.value;
          assert.equal(page.items.length, 100);
          assert.ok(page.nextCursor);
        } else {
          assertReport(
            result.value,
            scenario.name.startsWith("aging") ? "current" : "monthEnd",
            scenario.name.startsWith("aging") ? history.current : history.historical,
          );
        }
        if (index >= warmups) {
          raw.push(result.ms);
          responseBytes.push(result.bytes);
        }
      }
      scenarios.push({
        ...scenario,
        ...summarizeTradeSamples(raw, 1_000),
        responseBytes,
      });
      console.info(
        JSON.stringify({
          run,
          name: scenario.name,
          ...summarizeTradeSamples(raw, 1_000),
        }),
      );
    }
    {
      const scenario = {
        name: "gl-reconciliation",
        path: "/api/v1/trade/reports/reconciliation?company=DEFAULT",
      };
      const raw: number[] = [],
        responseBytes: number[] = [];
      for (let index = 0; index < warmups + samples; index++) {
        const result = await server.http(scenario.path, tradeReconciliationSchema);
        assert.ok(result.value.rows.length > 0);
        for (const row of result.value.rows) {
          assert.equal(row.openingGlMinor, 0);
          assert.equal(row.otherSourceMinor, row.glMinor - row.tradeGlMinor - row.openingGlMinor);
          assert.equal(
            row.tradeDifferenceMinor,
            row.tradeGlMinor + row.openingGlMinor - row.subledgerMinor,
          );
        }
        if (index >= warmups) {
          raw.push(result.ms);
          responseBytes.push(result.bytes);
        }
      }
      scenarios.push({
        ...scenario,
        ...summarizeTradeSamples(raw, 1_000),
        responseBytes,
      });
      console.info(
        JSON.stringify({
          run,
          name: scenario.name,
          ...summarizeTradeSamples(raw, 1_000),
        }),
      );
    }
    {
      // M1-R3: three report clients on separate connections fire together each round.
      const mix = [
        {
          name: "concurrent-aging-current-100",
          path: "/api/v1/trade/reports/open-items?company=DEFAULT&limit=100",
          basis: "current" as const,
          totals: history.current,
        },
        {
          name: "concurrent-historical-balances-2026-06",
          path: "/api/v1/trade/reports/open-items?company=DEFAULT&month=2026-06&limit=100",
          basis: "monthEnd" as const,
          totals: history.historical,
        },
        {
          name: `concurrent-party-${history.party}-aging-current-100`,
          path: `/api/v1/trade/reports/open-items?company=DEFAULT&party=${history.party}&limit=100`,
          basis: "current" as const,
          totals: history.partyCurrent,
        },
      ];
      assert.equal(mix.length, concurrentReports);
      const raw = mix.map(() => [] as number[]),
        bytes = mix.map(() => [] as number[]),
        wall: number[] = [];
      for (let index = 0; index < warmups + samples; index++) {
        const started = performance.now();
        const results = await Promise.all(
          mix.map((scenario) =>
            server.http(scenario.path, tradeReportSchema, undefined, server.concurrent),
          ),
        );
        const elapsed = performance.now() - started;
        results.forEach((result, slot) => {
          assertReport(result.value, mix[slot].basis, mix[slot].totals);
          if (index >= warmups) {
            raw[slot].push(result.ms);
            bytes[slot].push(result.bytes);
          }
        });
        if (index >= warmups) wall.push(elapsed);
      }
      mix.forEach((scenario, slot) => {
        const summary = summarizeTradeSamples(raw[slot], 1_000);
        scenarios.push({
          name: scenario.name,
          path: scenario.path,
          ...summary,
          responseBytes: bytes[slot],
        });
        console.info(JSON.stringify({ run, name: scenario.name, ...summary }));
      });
      // A round ends with its slowest response; it is held to the same per-request budget.
      const summary = summarizeTradeSamples(wall, 1_000);
      scenarios.push({
        name: "concurrent-3-reports-round",
        path: mix.map((scenario) => scenario.path).join(" | "),
        ...summary,
        responseBytes: wall.map((_, sample) => bytes.reduce((n, values) => n + values[sample], 0)),
      });
      console.info(JSON.stringify({ run, name: "concurrent-3-reports-round", ...summary }));
    }
    for (const side of ["AP", "AR"] as const) {
      for (const operation of ["preview", "confirm"] as const) {
        const raw: number[] = [],
          responseBytes: number[] = [];
        const path = `/api/v1/trade/invoices${operation === "preview" ? "/preview" : ""}`;
        for (let index = 0; index < warmups + samples; index++) {
          const command = invoice(side, orderId);
          const previewResult = await server.http(
            "/api/v1/trade/invoices/preview",
            tradeInvoicePreviewSchema,
            command,
          );
          const preview = previewResult.value;
          assert.equal(preview.calculation.lines.length, 100);
          assert.equal(preview.poMatch, side === "AP" ? "matched" : "notApplicable");
          assert.equal(preview.matches.length, side === "AP" ? 100 : 0);
          const journalLines = preview.journal.journals.flatMap((journal) => journal.lines).length;
          assert.ok(journalLines >= 200, "100 distinct dimension segments");
          let result: { ms: number; bytes: number } = previewResult;
          if (operation === "confirm") {
            const confirmed = await server.http(path, tradeInvoiceReceiptSchema, {
              command,
              fingerprint: preview.fingerprint,
              idempotencyKey: randomUUID(),
              confirmation: "POST",
              // AI-10 (D870): even samples carry the AI label, so the origin insert is timed.
              ...(index % 2 === 0 ? { aiFilled: true } : {}),
            });
            const receipt = confirmed.value;
            assert.equal(receipt.documentId, command.documentId);
            assert.equal(receipt.gross, preview.calculation.gross);
            assert.equal(receipt.journalIds.length, 1);
            postedGlLines += journalLines;
            result = confirmed;
          }
          if (index >= warmups) {
            raw.push(result.ms);
            responseBytes.push(result.bytes);
          }
        }
        scenarios.push({
          name: `${side.toLowerCase()}-invoice-${operation}-100`,
          path,
          ...summarizeTradeSamples(raw, 2_000),
          responseBytes,
        });
        console.info(
          JSON.stringify({
            run,
            name: scenarios.at(-1)?.name,
            ...summarizeTradeSamples(raw, 2_000),
          }),
        );
      }
    }
  } finally {
    await server.close();
  }
  const finalShape = assertTradeFixture(
    filename,
    2 * (warmups + samples),
    postedGlLines,
    history.fixtureShape,
  );
  return {
    run,
    startedEnvironment: before,
    endedEnvironment: machine(),
    transport: {
      entrypoint: "packages/infra/src/main.ts",
      protocol: "HTTP/1.1 loopback, keep-alive",
      host: "127.0.0.1",
      port: server.port,
      pid: server.pid,
      readWorkers: Math.max(2, Math.min(3, availableParallelism() - 1)),
      writerWorkers: 1,
      concurrency: { serial: 1, concurrentReports },
      elapsedIncludes:
        "loopback request, production worker dispatch, SQL, complete response serialization/transfer, client JSON decoding and shared response-contract parsing",
      confirmationExcludes:
        "The separately requested prerequisite preview; confirmation still recomputes/validates and commits through production code.",
    },
    initialShape,
    finalShape,
    scenarios,
    pass: scenarios.every((scenario) => scenario.pass),
    d18: scenarios.filter((scenario) => scenario.d18).map((scenario) => scenario.name),
  };
}

export async function runTradeBenchmark() {
  await mkdir(dirname(output), { recursive: true });
  // Repo-local, uniquely owned new fixtures only. No path/env override can target a user ledger.
  const directory = await mkdtemp(join(dirname(output), "trade-fixtures-"));
  const template = join(directory, "synthetic.sqlite");
  const runs: Awaited<ReturnType<typeof runOnce>>[] = [];
  const startedAt = new Date().toISOString();
  let fixture: Awaited<ReturnType<typeof generateTradeFixture>> | undefined;
  let history: ReturnType<typeof addTradeHistory> | undefined;
  try {
    fixture = await generateTradeFixture(template);
    console.info("M1-R3: adding deterministic settlement/adjustment history");
    const loadStarted = performance.now();
    history = addTradeHistory(template);
    const historyShape = assertTradeHistory(template, history.expected);
    const historyLoadMs = performance.now() - loadStarted;
    assertTradeFixture(template, 0, 0, history.expected.fixtureShape);
    console.info("M1-R3: verified exact fixture shape; starting three production HTTP repetitions");
    await writeFile(
      `${output}-fixture.json`,
      JSON.stringify(
        {
          ...fixture,
          history: {
            ...history,
            load: tradeHistoryLoad,
            shape: historyShape,
            historyLoadMs,
          },
          bytes: (await stat(template)).size,
        },
        null,
        2,
      ),
    );
    for (let run = 1; run <= repeats; run++) {
      const filename = join(directory, `run-${run}.sqlite`);
      await copyFile(template, filename);
      const result = await runOnce(filename, run, history.expected);
      runs.push(result);
      await writeFile(`${output}-run-${run}.json`, JSON.stringify(result, null, 2));
      await rm(filename);
    }
  } finally {
    await writeFile(
      `${output}.json`,
      JSON.stringify(
        {
          benchmark: "M1-07/M1-R3 production HTTP trade with settlement history",
          measurementVersion: "http-contract-v3-history-concurrency",
          startedAt,
          endedAt: new Date().toISOString(),
          environment: machine(),
          load: tradeLoad,
          historyLoad: tradeHistoryLoad,
          repeats,
          warmups,
          samples,
          fixture: fixture && { ...fixture, history },
          runs,
          pass: runs.length === repeats && runs.every((run) => run.pass),
          d18: runs.flatMap((run) => run.d18.map((name) => ({ run: run.run, name }))),
          scope:
            "Hot serial reads, then 3 concurrent report clients (separate keep-alive connections, fired together per round), before measured writes. The capacity fixture carries 200,000 settlements (average 2 per invoice item, 20% fully settled) plus 2,500 cancellations and 2,500 advance+apply adjustments (5% of invoices adjusted), loaded directly with triggers and foreign keys enabled. Reports include all-party aggregation, not only page SQL. AP PO-matched/AR invoices each have 100 VAT lines and 100 distinct dimension segments. Fresh copy of identical synthetic fixture and a new production child per repeat.",
        },
        null,
        2,
      ),
    );
    await rm(directory, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 200,
    });
  }
  if (runs.some((run) => !run.pass)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await runTradeBenchmark();
