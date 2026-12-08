import { formatMinor } from "@erp/core/domain";
import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  invoiceBody,
  invoiceInterpretHarness,
  sentInvoiceContext,
} from "../support/ai-interpret-invoice-http.ts";
import { markerInvoice, markerLine } from "../support/ai-interpret-invoice-markers.ts";
import { tradeCompany } from "../support/ai-interpret-trade.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { invoice } from "../support/trade-ledger.ts";

// AI-21 (D1038) AC 1, 2, 2a, 3 and 8 (AC 4 and 5: ai-interpret-trade-invoice-privacy.test.ts) on company AI under the fixed clock 2026-03-10T12:00Z.
// The two-line AR invoice of 2026-01-30 (N30: due 2026-03-01, 1.5 % until 2026-02-06) is
// 3 × 100.00 + 2 × 50.00 = 400.00 net, 52.00 tax, 452.00 gross at 13 % (hand-checked constants).
const start = invoiceInterpretHarness();
const money = (minor: number) => formatMinor(minor, 2);
const noActions = { count: 0, gross: "0.00" };

type Started = Awaited<ReturnType<typeof start>>;
/** What the read endpoint shows for `documentId`, in the context's shape. */
async function readShown(read: Started["read"], documentId: string) {
  const detail = await read(documentId);
  const { document, openItem } = detail;
  const amounts = ({ net, tax, gross }: { net: number; tax: number; gross: number }) => ({
    net: money(net),
    tax: money(tax),
    gross: money(gross),
  });
  return {
    shown: {
      dueDate: document.dueDate,
      status: openItem.status,
      poMatch: document.poMatch,
      aiFilled: detail.aiFilled,
      totals: amounts(document),
      remaining: amounts({
        net: openItem.remainingNet,
        tax: openItem.remainingTax,
        gross: openItem.remainingGross,
      }),
      lines: document.lines.map(amounts),
    },
    detail,
  };
}

it("sends a part-paid, credited, overdue invoice as its read endpoint shows it (AC1, AC8)", async () => {
  const { target, adapter, post, read, settle, credit } = await start();
  const id = await post(markerInvoice("2026-01-30"));
  await settle("2026-02-05", { [id]: 20000 }, true);
  const credited = await credit("2026-02-10", id, "LI21ZX2", "1");
  await expectNoWritesTo(target.filename, async () => {
    const answer = await askInterpret(target, invoiceBody(id));
    expect(answer).toMatchObject({ status: "answer", text: expect.stringContaining("452.00") });
  });
  const { shown, detail } = await readShown(read, id);
  const context = sentInvoiceContext(adapter);
  expect(context).toMatchObject(shown);
  expect(context).toEqual({
    scope: "tradeInvoice",
    teaching: false,
    language: "zh",
    side: "AR",
    currency: "CNY",
    accountingDate: "2026-01-30",
    documentDate: "2026-01-30",
    dueDate: "2026-03-01",
    discountDate: "2026-02-06",
    discountPercent: "1.5",
    businessDay: "2026-03-10",
    status: "open",
    overdueDays: 9,
    poMatch: "notApplicable",
    fromOrder: false,
    aiFilled: false,
    totals: { net: "400.00", tax: "52.00", gross: "452.00" },
    // The credit is its own item until applied, so only the 200.00 payment is off the balance.
    remaining: { net: "223.01", tax: "28.99", gross: "252.00" },
    settlements: { count: 1, gross: "200.00", cash: "197.35", discount: "2.65" },
    actions: {
      advance: noActions,
      credit: { count: 1, gross: money(credited.gross) },
      apply: noActions,
      cancel: noActions,
      reverse: noActions,
    },
    lineCount: 2,
    lines: [
      {
        lineNo: 1,
        quantity: "3",
        unitPrice: "100.00",
        net: "300.00",
        tax: "39.00",
        gross: "339.00",
      },
      {
        lineNo: 2,
        quantity: "2",
        unitPrice: "50.00",
        net: "100.00",
        tax: "13.00",
        gross: "113.00",
      },
    ].map((line) => ({ ...line, discountPercent: "0", ratePercent: "13" })),
    omittedLines: 0,
  });
  expect(credited.gross).toBe(5650);
  expect(detail.actions.map(({ receipt }) => receipt.kind)).toEqual(["credit"]);
  const [allocation] = detail.settlements[0].allocations;
  expect([allocation.gross, allocation.cash, allocation.discount]).toEqual([20000, 19735, 265]);
}, 60_000);

it("dates open, settled, cancelled and AP invoices on the business day like the read endpoint (AC2)", async () => {
  const { target, adapter, post, read, settle, cancel } = await start();
  const notDue = await post(markerInvoice("2026-02-20"));
  const dueToday = await post(markerInvoice("2026-02-08"));
  const settled = await post(markerInvoice("2026-01-30"));
  await settle("2026-02-20", { [settled]: 45200 });
  const cancelled = await post(markerInvoice("2026-01-30"));
  await cancel("2026-02-20", cancelled);
  const payable = await post(invoice({ company: tradeCompany, accountingDate: "2026-01-20" }));
  const cases = [
    [notDue, "open", 0, "2026-03-22"],
    [dueToday, "open", 0, "2026-03-10"],
    [settled, "settled", null, "2026-03-01"],
    [cancelled, "cancelled", null, "2026-03-01"],
    [payable, "open", 21, "2026-02-17"],
  ] as const;
  for (const [documentId, status, overdueDays, dueDate] of cases) {
    await askInterpret(target, invoiceBody(documentId));
    const context = sentInvoiceContext(adapter);
    expect(context).toMatchObject({ status, overdueDays, dueDate, businessDay: "2026-03-10" });
    expect(context).toMatchObject((await readShown(read, documentId)).shown);
  }
  expect(sentInvoiceContext(adapter).side).toBe("AP");
}, 60_000);

it("reads the clock once per request: 23:59:59.999 on the due day is not overdue (AC2)", async () => {
  let calls = 0;
  let counting = false;
  const clock = {
    now() {
      if (!counting) return "2026-03-10T08:00:00.000Z";
      calls += 1;
      return calls === 1 ? "2026-03-10T23:59:59.999Z" : "2026-03-11T00:00:00.000Z";
    },
  };
  const { target, adapter, post } = await start("demo", clock);
  const id = await post(markerInvoice("2026-02-08"));
  counting = true;
  await askInterpret(target, invoiceBody(id));
  expect(calls).toBe(1);
  expect(sentInvoiceContext(adapter)).toMatchObject({
    status: "open",
    dueDate: "2026-03-10",
    businessDay: "2026-03-10",
    overdueDays: 0,
  });
});

it("counts a reversed two-invoice payment only by what it restored to this invoice (AC2a)", async () => {
  const { target, adapter, post, read, settle, reverse } = await start();
  // A: 150.00 + 19.50 VAT = 169.50; B: 80.00 + 10.40 VAT = 90.40. Paid A 60.00 and B 40.00 at once.
  const a = await post(markerInvoice("2026-01-30", [markerLine(1, "1", "150.00")]));
  const b = await post(markerInvoice("2026-01-30", [markerLine(1, "1", "80.00")]));
  const payment = await settle("2026-02-20", { [a]: 6000, [b]: 4000 });
  await reverse("2026-02-25", payment.paymentId, [a, b]);
  const { shown } = await readShown(read, a);
  const whole = ["100.00", "40.00"];
  for (const amount of whole) expect(JSON.stringify(shown)).not.toContain(amount);
  await askInterpret(target, invoiceBody(a));
  const contextA = sentInvoiceContext(adapter);
  expect(contextA).toMatchObject(shown);
  expect(contextA.actions.reverse).toEqual({ count: 1, gross: "60.00" });
  expect(contextA.settlements).toEqual({
    count: 1,
    gross: "60.00",
    cash: "60.00",
    discount: "0.00",
  });
  expect(contextA.remaining.gross).toBe("169.50");
  for (const amount of whole) expect(JSON.stringify(contextA)).not.toContain(amount);
  await askInterpret(target, invoiceBody(b));
  expect(sentInvoiceContext(adapter).actions.reverse).toEqual({ count: 1, gross: "40.00" });
}, 60_000);

it("lists lines 1–10 of a 12-line invoice and totals all 12 (AC3)", async () => {
  const { target, adapter, post } = await start();
  const lines = Array.from({ length: 12 }, (_line, at) => markerLine(at + 1, String(at + 1)));
  const id = await post(markerInvoice("2026-02-20", lines));
  await askInterpret(target, invoiceBody(id));
  const context = sentInvoiceContext(adapter);
  expect(context.lines.map((line) => line.lineNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(context).toMatchObject({ lineCount: 12, omittedLines: 2 });
  // Σ n × 100.00 over 1–12 = 7,800.00 net at 13 %.
  expect(context.totals).toEqual({ net: "7800.00", tax: "1014.00", gross: "8814.00" });
}, 60_000);
