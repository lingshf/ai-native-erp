import { tradeOrderSchema } from "@erp/core/contracts/trade-documents";
import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  markers,
  orderBody,
  PURCHASE,
  purchaseOrder,
  SALES,
  salesOrder,
  sentOrder,
  storedSecrets,
  tradeOrderInterpretHarness,
} from "../support/ai-interpret-trade-order-http.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { httpCall } from "../support/textbook-http.ts";

// AI-16 (D1008) AC 1–5 and 8. The sales order: line 1 10 × 10.00 and line 2 5 × 20.00 at 6%, each
// 100.00 + 6.00 = 106.00 (hand-checked constants); line 1 invoiced 4.
const start = tradeOrderInterpretHarness();
const contextKeys = [
  "scope",
  "teaching",
  "language",
  "side",
  "currency",
  "orderDate",
  "priceIncludesTax",
  "rounding",
  "aiFilled",
  "totals",
  "invoicing",
  "lineCount",
  "lines",
  "omittedLines",
];
const lineKeys = [
  "lineNo",
  "quantity",
  "unitPrice",
  "discountPercent",
  "net",
  "tax",
  "gross",
  "invoicedQuantity",
  "creditedQuantity",
  "remaining",
];
const amounts = { net: "100.00", tax: "6.00", gross: "106.00" };
const sorted = (keys: readonly string[]) => [...keys].sort();

it("sends a partly invoiced sales order with its totals and per-line quantities (AC1, AC8)", async () => {
  const { target, adapter, place, invoiceLine } = await start();
  await place(
    salesOrder(SALES, [
      ["OL1", "10", "10.00"],
      ["OL2", "5", "20.00"],
    ]),
  );
  await invoiceLine(salesOrder(SALES, [["OL1", "10", "10.00"]]), "OL1", "4");
  const read = tradeOrderSchema.parse(
    await httpCall(target.base)("GET", `/api/v1/trade/orders/${SALES}?company=AI`),
  );
  expect(read.lines.map(({ net, tax, gross }) => ({ net, tax, gross }))).toEqual([
    { net: 10000, tax: 600, gross: 10600 },
    { net: 10000, tax: 600, gross: 10600 },
  ]);
  await expectNoWritesTo(target.filename, async () => {
    const answer = await askInterpret(target, orderBody(SALES));
    expect(answer).toMatchObject({ status: "answer", text: expect.stringContaining("未开票 6") });
  });
  expect(sentOrder(adapter)).toEqual({
    scope: "tradeOrder",
    teaching: false,
    language: "zh",
    side: "sales",
    currency: "CNY",
    orderDate: "2026-01-10",
    priceIncludesTax: false,
    rounding: "line",
    aiFilled: false,
    totals: { net: "200.00", tax: "12.00", gross: "212.00" },
    invoicing: "partial",
    lineCount: 2,
    lines: [
      { lineNo: 1, quantity: "10", unitPrice: "10.00", invoicedQuantity: "4", remaining: "6" },
      { lineNo: 2, quantity: "5", unitPrice: "20.00", invoicedQuantity: "0", remaining: "5" },
    ].map((line) => ({ ...line, discountPercent: "0", ...amounts, creditedQuantity: "0" })),
    omittedLines: 0,
  });
}, 60_000);

it("matches the order page and list for purchase none / full and after a credit note (AC2)", async () => {
  const { target, adapter, place, invoiceLine, credit } = await start();
  const call = httpCall(target.base);
  const placed = purchaseOrder();
  await place(placed);
  const status = async () => {
    await askInterpret(target, orderBody(PURCHASE));
    const listed = await call("GET", "/api/v1/trade/orders?company=AI&limit=50");
    const row = listed.items.find((item: { orderId: string }) => item.orderId === PURCHASE);
    const page = await call("GET", `/api/v1/trade/orders/${PURCHASE}/invoicing?company=AI`);
    const sent = sentOrder(adapter);
    expect(sent.invoicing).toBe(row.invoicing);
    return { sent, page };
  };
  const before = await status();
  expect(before.sent).toMatchObject({ side: "purchase", invoicing: "none" });
  const first = await invoiceLine(placed, "OL1", "10");
  await invoiceLine(placed, "OL2", "4");
  expect((await status()).sent.invoicing).toBe("full");
  await credit(first, "3");
  const { sent, page } = await status();
  expect(sent.invoicing).toBe("partial");
  expect(sent.lines[0]).toMatchObject({ invoicedQuantity: "7", creditedQuantity: "3" });
  const shown = page.order.lines.map(
    (line: { quantity: string }, at: number) =>
      Number(line.quantity) - Number(page.invoiced[at].invoicedQuantity),
  );
  expect(sent.lines.map((line) => Number(line.remaining))).toEqual(shown);
}, 60_000);

it("lists lines 1–10 of a 12-line order and totals all 12 (AC3)", async () => {
  const { target, adapter, place } = await start();
  const lines = Array.from({ length: 12 }, (_line, at): [string, string, string] => [
    `OL${at + 1}`,
    "1",
    "10.00",
  ]);
  await place(salesOrder(SALES, lines.reverse()));
  await askInterpret(target, orderBody(SALES));
  const sent = sentOrder(adapter);
  expect(sent.lines.map((line) => line.lineNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(sent).toMatchObject({ lineCount: 12, omittedLines: 2 });
  expect(sent.totals).toEqual({ net: "120.00", tax: "7.20", gross: "127.20" });
}, 60_000);

it("sends exactly the whitelisted keys and none of the order's identities (AC4)", async () => {
  const { target, adapter, place, invoiceLine, credit } = await start("copilot");
  const placed = salesOrder(SALES, [
    ["OL1", "10", "10.00"],
    ["OL2", "5", "20.00"],
  ]);
  await place(placed);
  await credit(await invoiceLine(placed, "OL1", "4"), "1");
  await askInterpret(target, orderBody(SALES, {}, { teaching: true, language: "en" }));
  const sent = sentOrder(adapter);
  expect(sorted(Object.keys(sent))).toEqual(sorted(contextKeys));
  expect(sorted(Object.keys(sent.totals))).toEqual(sorted(["net", "tax", "gross"]));
  for (const line of sent.lines) expect(sorted(Object.keys(line))).toEqual(sorted(lineKeys));
  expect(sent.lines[0]?.creditedQuantity).toBe("1");
  const secrets = [...Object.values(markers), SALES, "OL1", "OL2"];
  const stored = storedSecrets(target.filename);
  expect(stored.length).toBeGreaterThanOrEqual(9);
  const wire = JSON.stringify(adapter.sent());
  expect(wire).toContain('"remaining":"7"');
  for (const payload of [wire, JSON.stringify(adapter.calls)])
    for (const secret of [...secrets, ...stored]) expect(payload).not.toContain(secret);
}, 60_000);

it("answers 404 for an unknown or another company's order and 400 for a bad request (AC5)", async () => {
  const { target, adapter, place } = await start();
  await place(salesOrder(SALES, [["OL1", "1", "10.00"]]));
  await target.master.createCompany({
    code: "OTHER",
    name: "Other",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "annual",
  });
  for (const body of [orderBody("NOPE"), orderBody(SALES, {}, { company: "OTHER" })])
    expect((await target.send("interpret", body)).status).toBe(404);
  for (const body of [
    orderBody("so 1"),
    orderBody(""),
    orderBody(SALES, { party: markers.party }),
    orderBody(SALES, {}, { lines: [] }),
  ])
    expect((await target.send("interpret", body)).status).toBe(400);
  expect(adapter.calls).toHaveLength(0);
}, 60_000);
