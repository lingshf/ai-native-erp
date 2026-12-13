// FG27-A (D1185) test support: the task book's fixed ledger, built through the public HTTP API over
// aiHttpFixture's company AI (CNY, scale 2). Start month M = 2026-03 (day 0 = 2026-03-01), cut-off
// 2026-02-28. Cash 50,000.00 at the cut-off. AR: A 30,000.00 due day 3, B 20,000.00 due day 10,
// C 5,000.00 due day −5; AP: X 60,000.00 due day 5, Y 40,000.00 due day 20; an AR credit 1,000.00
// on A's second line (unscheduled). Due dates come from the party terms (C1 and V1 N30, C5 N5).
import { randomUUID } from "node:crypto";
import { JournalService } from "@erp/core/application";
import type { TradeInvoiceCommand } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import type { aiHttpFixture } from "./ai-http.ts";
import { seedTrade, tradeCompany } from "./ai-interpret-trade.ts";
import { invoice, line } from "./trade-ledger.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
type Json = Record<string, unknown>;

export const forecastQuery = (changes: Record<string, string> = {}) =>
  new URLSearchParams({
    company: tradeCompany,
    month: "2026-03",
    weeks: "4",
    arDelay: "0",
    apDelay: "0",
    overdue: "firstWeek",
    ...changes,
  }).toString();

async function send(fixture: Fixture, path: string, body: unknown, status: number) {
  const response = await fetch(`${fixture.base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await response.json()) as Json;
  if (response.status !== status)
    throw new Error(`${path} ${response.status} ${JSON.stringify(json)}`);
  return json;
}

const header = (date: string) => ({ accountingDate: date, documentDate: date, taxDate: date });

/** Posts an invoice of whole-unit tax-inclusive lines through preview and confirm. */
export async function postInvoice(
  fixture: Fixture,
  side: "AR" | "AP",
  party: string,
  date: string,
  amounts: readonly string[],
) {
  const command: TradeInvoiceCommand = invoice({
    company: tradeCompany,
    side,
    party,
    ...header(date),
    priceIncludesTax: true,
    lines: amounts.map((unitPrice, index) =>
      line({
        lineId: `L${index + 1}`,
        product: side === "AR" ? "CONSULT" : "RENT",
        quantity: "1",
        unitPrice,
      }),
    ),
  });
  const preview = await send(fixture, "/api/v1/trade/invoices/preview", command, 200);
  const confirm = { command, fingerprint: preview.fingerprint, idempotencyKey: randomUUID() };
  await send(fixture, "/api/v1/trade/invoices", { ...confirm, confirmation: "POST" }, 201);
  return command.documentId;
}

async function postAction(fixture: Fixture, command: Json) {
  const preview = await send(fixture, "/api/v1/trade/actions/preview", command, 200);
  const body = { command, fingerprint: preview.fingerprint, idempotencyKey: randomUUID() };
  await send(fixture, "/api/v1/trade/actions", { ...body, confirmation: "POST" }, 201);
}

/** Credits `invoiceId`'s line `L2` (one unit) on `date`: an open AR credit item. */
export function postCredit(fixture: Fixture, invoiceId: string, date: string, revision = 1) {
  return postAction(fixture, {
    company: tradeCompany,
    actionId: randomUUID(),
    ...header(date),
    kind: "credit",
    invoiceId,
    revision,
    lines: [{ sourceLineId: "L2", quantity: "1" }],
  });
}

/** Debits cash 1000 by `amount` against revenue 4000 on `date` (no open item). */
export async function postCash(fixture: Fixture, date: string, amount: string) {
  const journals = new JournalService(fixture.store, journalTools);
  const leg = (account: string, debit: string, credit: string) => ({
    ...{ account, debit, credit },
    ...{ dimensions: {}, suspense: null },
  });
  const saved = await journals.save(tradeCompany, {
    id: randomUUID(),
    revision: 0,
    sourceRef: `FICTIONAL-FG27-${randomUUID()}`,
    date,
    memo: "FG27 opening cash",
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: [leg("1000", amount, ""), leg("4000", "", amount)],
  } as never);
  const preview = await journals.preview(tradeCompany, saved);
  await journals.confirm({
    company: tradeCompany,
    draftId: saved.id,
    revision: saved.revision,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/** The task book's fixed ledger; returns the document ids. */
export async function seedForecastLedger(fixture: Fixture) {
  await seedTrade(fixture);
  await postCash(fixture, "2026-02-01", "50000.00");
  const a = await postInvoice(fixture, "AR", "C1", "2026-02-02", ["29000.00", "1000.00"]);
  const b = await postInvoice(fixture, "AR", "C1", "2026-02-09", ["20000.00"]);
  const c = await postInvoice(fixture, "AR", "C5", "2026-02-19", ["5000.00"]);
  const x = await postInvoice(fixture, "AP", "V1", "2026-02-04", ["60000.00"]);
  const y = await postInvoice(fixture, "AP", "V1", "2026-02-19", ["40000.00"]);
  await postCredit(fixture, a, "2026-02-20");
  return { a, b, c, x, y };
}

/** Use case 8: on day 3 (2026-03-04) cash 30,000.00 settles A; AR invoice D 7,000.00 on day 2. */
export async function postAfterCutoff(fixture: Fixture, a: string, revision = 2) {
  await send(fixture, "/api/v1/trade/settlements", await settlementBody(fixture, a, revision), 201);
  return postInvoice(fixture, "AR", "C5", "2026-03-03", ["7000.00"]);
}

async function settlementBody(fixture: Fixture, itemId: string, revision: number) {
  const command = {
    company: tradeCompany,
    ...header("2026-03-04"),
    paymentId: randomUUID(),
    side: "AR",
    party: "C1",
    currency: "CNY",
    items: [{ itemId, revision, gross: 3_000_000, takeDiscount: false }],
  };
  const preview = await send(fixture, "/api/v1/trade/settlements/preview", command, 200);
  return {
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  };
}
