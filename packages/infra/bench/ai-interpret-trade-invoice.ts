// AI-21 AC11 (D1038): the `tradeInvoice` interpret context of one 100-line sales invoice with 50
// payment allocations and 20 credit actions, read through the production worker dispatch
// (`aiContext.interpret`), 4 warmups + 24 samples, p95 ≤ 1,000 ms. The payments are 50 receipts
// of 1.00 each and the credits take 1 of each of the first 20 lines. No model call.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { invoice, line, seedTradeTemplate } from "../test/support/trade-ledger.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { machine } from "./trade-http.ts";

const BUDGET_MS = 1000;
const COMPANY = "DEFAULT";
const LINES = 100;
const PAYMENTS = 50;
const CREDITS = 20;
type Docs = ReturnType<SqliteExecutor["services"]>["tradeDocs"];

const dated = (day: number) => {
  const date = `2026-01-${String(day).padStart(2, "0")}`;
  return { company: COMPANY, accountingDate: date, documentDate: date, taxDate: date };
};
const confirmation = () => ({ idempotencyKey: randomUUID(), confirmation: "POST" as const });

/** Posts the invoice (2 CONSULT a line at 100.00), pays 1.00 fifty times and credits 20 lines. */
async function seedInvoice(docs: Docs) {
  const command = invoice({
    side: "AR",
    party: "C1",
    ...dated(20),
    lines: Array.from({ length: LINES }, (_line, at) =>
      line({ lineId: `L${at + 1}`, product: "CONSULT", quantity: "2", unitPrice: "100.00" }),
    ),
  });
  const preview = await docs.preview(command);
  await docs.confirm({ command, fingerprint: preview.fingerprint, ...confirmation() });
  const itemId = command.documentId;
  const revision = async () => (await docs.detail(COMPANY, itemId)).openItem.revision;
  for (let at = 0; at < PAYMENTS; at++) {
    const payment = {
      ...dated(21),
      paymentId: randomUUID(),
      side: "AR" as const,
      party: "C1",
      currency: "CNY",
      items: [{ itemId, revision: await revision(), gross: 100, takeDiscount: false }],
    };
    const { fingerprint } = await docs.previewSettlement(payment);
    await docs.confirmSettlement({ command: payment, fingerprint, ...confirmation() });
  }
  for (let at = 0; at < CREDITS; at++) {
    const credit = {
      ...dated(25),
      actionId: randomUUID(),
      kind: "credit" as const,
      invoiceId: itemId,
      revision: await revision(),
      lines: [{ sourceLineId: `L${at + 1}`, quantity: "1" }],
    };
    const { fingerprint } = await docs.previewAction(credit);
    await docs.confirmAction({ command: credit, fingerprint, ...confirmation() });
  }
  return itemId;
}

async function measureContext(executor: SqliteExecutor, documentId: string) {
  const input = {
    company: COMPANY,
    month: "2026-01",
    scope: { kind: "tradeInvoice" as const, documentId },
    teaching: true,
    language: "zh" as const,
  };
  const read = executor.services().aiContext.interpret;
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    const context = await read(input);
    const elapsed = performance.now() - started;
    if (context.scope !== "tradeInvoice") throw new Error("not a tradeInvoice context");
    assert.equal(context.lineCount, LINES, "every line counted");
    assert.equal(context.lines.length, 10, "the first 10 lines");
    assert.equal(context.omittedLines, LINES - 10, "the rest of the lines");
    assert.equal(context.settlements.count, PAYMENTS, "every payment counted");
    assert.equal(context.actions.credit.count, CREDITS, "every credit counted");
    if (iteration >= warmups) rawMs.push(elapsed);
  }
  return { ...summarize(rawMs), readWorkers: executor.readers };
}

export async function aiInterpretTradeInvoiceBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-trade-invoice-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await seedTradeTemplate(filename);
    const executor = await SqliteExecutor.create({ filename, readers: 2 });
    let context: Awaited<ReturnType<typeof measureContext>>;
    try {
      const documentId = await seedInvoice(executor.services().tradeDocs);
      context = await measureContext(executor, documentId);
    } finally {
      await executor.close();
    }
    return {
      kind: "production-worker-ai-interpret-trade-invoice-context-read",
      ledger: `one ${LINES}-line sales invoice with ${PAYMENTS} payment allocations and ${CREDITS} credit actions`,
      warmups,
      samples,
      machine: machine(),
      context: { ...context, p95BudgetMs: BUDGET_MS },
      pass: context.p95Ms <= BUDGET_MS,
      note: "The AI-21 tradeInvoice context (status and overdue days, totals, remaining, payment and adjustment totals, first 10 lines) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error("Usage: node packages/infra/bench/ai-interpret-trade-invoice.ts OUTPUT.json");
  const result = await aiInterpretTradeInvoiceBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { p50Ms, p95Ms } = result.context;
  console.log(JSON.stringify({ output, p50Ms, p95Ms }));
  if (!result.pass) throw new Error(`AI-21 tradeInvoice context p95 ${p95Ms}ms > ${BUDGET_MS}ms`);
}
