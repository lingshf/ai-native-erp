// FAMA-05 (D859) test support: runs a merchandising sample's trade steps through the public HTTP
// API only; every document is previewed, then confirmed. Each step's recorded intermediate values
// (due date, totals, remaining balances) are asserted as soon as the step posts.
import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import type {
  TextbookApplyStep,
  TextbookInvoiceStep,
  TextbookReturnStep,
  TextbookSettlementStep,
  TextbookTradeStep,
  TradeCycleScenario,
} from "@erp/core/textbook";
import { type Body, type Call, minor } from "./textbook-http.ts";

/** The state shared by one company's steps: each step's open item id. */
interface Run {
  readonly call: Call;
  readonly company: string;
  readonly sample: TradeCycleScenario;
  readonly items: Map<string, string>;
}

/** Previews `command` at `path`, then confirms it with the previewed fingerprint. */
async function confirmed(call: Call, path: string, command: object) {
  const preview = await call("POST", `${path}/preview`, command);
  return await call("POST", path, {
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/** The current open item of step `step`, with its revision. */
async function openItem(run: Run, step: string) {
  const page = await run.call("GET", `/api/v1/trade/open-items?company=${run.company}&limit=100`);
  const item = page.items.find((candidate: Body) => candidate.itemId === run.items.get(step));
  if (!item) throw new Error(`No open item for step ${step}`);
  return item;
}

const dated = (run: Run, day: string) => ({
  company: run.company,
  accountingDate: day,
  documentDate: day,
  taxDate: day,
});
const amount = (run: Run, value: string) => minor(value, run.sample.company.scale);
const totals = (run: Run, values: Record<string, string>) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, amount(run, value)]));

async function invoice(run: Run, step: TextbookInvoiceStep) {
  const documentId = randomUUID();
  await confirmed(run.call, "/api/v1/trade/invoices", {
    ...dated(run, step.date),
    documentId,
    side: step.side,
    party: step.party,
    externalInvoice: `${run.sample.id}-${step.id}`,
    currency: run.sample.company.currency,
    orderId: null,
    priceIncludesTax: false,
    rounding: "line",
    headerDimensions: {},
    matchingException: null,
    lines: [
      {
        lineId: "L1",
        product: run.sample.product.code,
        taxCode: run.sample.taxCode.code,
        quantity: step.quantity,
        unitPrice: step.unitPrice,
        discountPercent: "0",
        taxableCharge: "0",
        orderLineId: null,
        dimensions: {},
      },
    ],
  });
  run.items.set(step.id, documentId);
  const { net, tax, gross, dueDate } = step;
  expect(await openItem(run, step.id), `step ${step.id}`).toMatchObject({
    ...totals(run, { net, tax, gross }),
    dueDate,
    remainingGross: amount(run, gross),
  });
}

/** A credit on the invoice's only line whose goods come back into stock (INV-09, D698). */
async function salesReturn(run: Run, step: TextbookReturnStep) {
  const actionId = randomUUID();
  const source = await openItem(run, step.invoice);
  await confirmed(run.call, "/api/v1/trade/actions", {
    ...dated(run, step.date),
    actionId,
    kind: "credit",
    invoiceId: source.itemId,
    revision: source.revision,
    lines: [{ sourceLineId: "L1", quantity: step.quantity, movement: "return" }],
  });
  run.items.set(step.id, actionId);
  const { net, tax, gross } = step;
  expect(await openItem(run, step.id), `step ${step.id}`).toMatchObject(
    totals(run, { net, tax, gross }),
  );
}

async function apply(run: Run, step: TextbookApplyStep) {
  const source = await openItem(run, step.source);
  const target = await openItem(run, step.target);
  await confirmed(run.call, "/api/v1/trade/actions", {
    ...dated(run, step.date),
    actionId: randomUUID(),
    kind: "apply",
    sourceId: source.itemId,
    sourceRevision: source.revision,
    targetId: target.itemId,
    targetRevision: target.revision,
    gross: amount(run, step.gross),
  });
  expect((await openItem(run, step.target)).remainingGross, `step ${step.id}`).toBe(
    amount(run, step.targetRemaining),
  );
}

async function settle(run: Run, step: TextbookSettlementStep) {
  const item = await openItem(run, step.invoice);
  const receipt = await confirmed(run.call, "/api/v1/trade/settlements", {
    ...dated(run, step.date),
    paymentId: randomUUID(),
    side: step.side,
    party: item.party,
    currency: run.sample.company.currency,
    items: [
      {
        itemId: item.itemId,
        revision: item.revision,
        gross: amount(run, step.gross),
        takeDiscount: false,
      },
    ],
  });
  expect(receipt.allocations, `step ${step.id}`).toMatchObject([
    { remainingGross: amount(run, step.remaining) },
  ]);
}

/** Runs `steps` (default: all of the sample's) for `company` in order; returns each step's item id. */
export async function runTradeSteps(
  call: Call,
  company: string,
  sample: TradeCycleScenario,
  steps: readonly TextbookTradeStep[] = sample.steps,
) {
  const run: Run = { call, company, sample, items: new Map() };
  for (const step of steps) {
    if (step.kind === "invoice") await invoice(run, step);
    else if (step.kind === "return") await salesReturn(run, step);
    else if (step.kind === "apply") await apply(run, step);
    else await settle(run, step);
  }
  return run.items;
}
