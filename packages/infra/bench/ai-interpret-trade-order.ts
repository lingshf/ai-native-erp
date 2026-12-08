// AI-16 AC11 (D1008): the `tradeOrder` interpret context of a 100-line sales order with 3 invoices
// on every line and 1 credit note on every line of the first, read through the production worker
// dispatch (`aiContext.interpret`), 4 warmups + 24 samples, p95 ≤ 1,000 ms. The two application
// reads are the order and `tradeOrderInvoiced`, whose SQL is one invoiced-sum statement and one
// batched credit statement however many lines or documents the order has. No model call.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { invoice, line, order, seedTradeTemplate } from "../test/support/trade-ledger.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { machine } from "./trade-http.ts";

const BUDGET_MS = 1000;
const COMPANY = "DEFAULT";
const ORDER = "SO-BENCH-100";
const LINES = 100;
const INVOICES = 3;
const numbers = Array.from({ length: LINES }, (_line, at) => at + 1);
type Docs = ReturnType<SqliteExecutor["services"]>["tradeDocs"];

/** The order (10 CONSULT a line), 3 invoices of 2 a line and a credit of 1 a line on the first. */
async function seedOrder(docs: Docs) {
  const ordered = numbers.map((n) => ({
    lineId: `OL${n}`,
    product: "CONSULT",
    taxCode: "VAT",
    quantity: "10",
    unitPrice: "100.00",
    discountPercent: "0",
    taxableCharge: "0",
  }));
  await docs.createOrder(order({ orderId: ORDER, side: "AR", party: "C1", lines: ordered }));
  const dated = { accountingDate: "2026-01-20", documentDate: "2026-01-20", taxDate: "2026-01-20" };
  const invoices: string[] = [];
  for (let at = 0; at < INVOICES; at++) {
    const command = invoice({
      side: "AR",
      party: "C1",
      orderId: ORDER,
      ...dated,
      lines: numbers.map((n) =>
        line({
          lineId: `L${n}`,
          product: "CONSULT",
          quantity: "2",
          unitPrice: "100.00",
          orderLineId: `OL${n}`,
        }),
      ),
    });
    const preview = await docs.preview(command);
    await docs.confirm({
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
    });
    invoices.push(command.documentId);
  }
  const items = await docs.openItems(COMPANY, { limit: 500 });
  const first = items.items.find((item) => item.itemId === invoices[0]);
  if (!first) throw new Error("the first invoice is not open");
  const credit = {
    company: COMPANY,
    actionId: randomUUID(),
    ...dated,
    accountingDate: "2026-01-25",
    kind: "credit" as const,
    invoiceId: first.itemId,
    revision: first.revision,
    lines: numbers.map((n) => ({ sourceLineId: `L${n}`, quantity: "1" })),
  };
  const preview = await docs.previewAction(credit);
  await docs.confirmAction({
    command: credit,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

async function measureContext(executor: SqliteExecutor) {
  const input = {
    company: COMPANY,
    month: "2026-01",
    scope: { kind: "tradeOrder" as const, orderId: ORDER },
    teaching: true,
    language: "zh" as const,
  };
  const read = executor.services().aiContext.interpret;
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    const context = await read(input);
    const elapsed = performance.now() - started;
    if (context.scope !== "tradeOrder") throw new Error("not a tradeOrder context");
    assert.equal(context.lineCount, LINES, "every line counted");
    assert.equal(context.lines.length, 10, "the first 10 lines");
    assert.equal(context.omittedLines, LINES - 10, "the rest of the lines");
    assert.deepEqual(
      [
        context.lines[0]?.invoicedQuantity,
        context.lines[0]?.creditedQuantity,
        context.lines[0]?.remaining,
      ],
      ["5", "1", "5"],
      "3 × 2 invoiced, 1 credited",
    );
    if (iteration >= warmups) rawMs.push(elapsed);
  }
  return { ...summarize(rawMs), readWorkers: executor.readers };
}

export async function aiInterpretTradeOrderBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-trade-order-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await seedTradeTemplate(filename);
    const executor = await SqliteExecutor.create({ filename, readers: 2 });
    let context: Awaited<ReturnType<typeof measureContext>>;
    try {
      await seedOrder(executor.services().tradeDocs);
      context = await measureContext(executor);
    } finally {
      await executor.close();
    }
    return {
      kind: "production-worker-ai-interpret-trade-order-context-read",
      ledger: `one ${LINES}-line sales order, ${INVOICES} invoices on every line and 1 credit note on every line of the first`,
      warmups,
      samples,
      machine: machine(),
      context: { ...context, p95BudgetMs: BUDGET_MS },
      pass: context.p95Ms <= BUDGET_MS,
      note: "The AI-16 tradeOrder context (totals, invoicing status, first 10 lines with invoiced, credited and remaining quantities) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error("Usage: node packages/infra/bench/ai-interpret-trade-order.ts OUTPUT.json");
  const result = await aiInterpretTradeOrderBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { p50Ms, p95Ms } = result.context;
  console.log(JSON.stringify({ output, p50Ms, p95Ms }));
  if (!result.pass) throw new Error(`AI-16 tradeOrder context p95 ${p95Ms}ms > ${BUDGET_MS}ms`);
}
