import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  convertQuote,
  markers,
  quoteBody,
  quoteInterpretHarness,
  readQuote,
  saveQuote,
  sentContext,
} from "../support/ai-interpret-quote-http.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";

// AI-17 (D1012) AC 1, 2, 3 and 8 on a quote built for QF2 under the fixed clock 2026-03-10T12:00Z:
// line n is n × 100.00, less 10 % on even lines, at 13 % VAT, so the two-line quote is
// 100.00 + 180.00 net, 13.00 + 23.40 tax, 113.00 + 203.40 gross (hand-checked constants).
const start = quoteInterpretHarness();

it("sends an open two-line quote's status, days left, totals and lines (AC1, AC8)", async () => {
  const { target, adapter, call } = await start();
  const quote = await saveQuote(call, "QT-OPEN");
  const { businessDay: day } = await call("GET", "/api/v1/trade/business-day");
  await expectNoWritesTo(target.filename, async () => {
    const answer = await askInterpret(target, quoteBody("QT-OPEN"));
    expect(answer).toMatchObject({ status: "answer", text: expect.stringContaining("316.40") });
  });
  expect(day).toBe("2026-03-10");
  expect(quote.status).toBe("open");
  expect(sentContext(adapter)).toEqual({
    scope: "tradeQuote",
    teaching: false,
    language: "zh",
    currency: "CNY",
    quoteDate: "2026-03-10",
    validUntil: "2026-04-09",
    businessDay: day,
    status: quote.status,
    daysToExpiry: 30,
    priceIncludesTax: false,
    rounding: "line",
    aiFilled: false,
    totals: { net: "280.00", tax: "36.40", gross: "316.40" },
    lineCount: 2,
    lines: [
      { lineNo: 1, quantity: "1", unitPrice: "100.00", discountPercent: "0" },
      { lineNo: 2, quantity: "2", unitPrice: "100.00", discountPercent: "10" },
    ].map((line, at) => ({ ...line, ...amounts[at] })),
    omittedLines: 0,
  });
  const read = quote.lines.map(({ net, tax, gross }) => ({ net, tax, gross }));
  expect(read).toEqual([
    { net: 10000, tax: 1300, gross: 11300 },
    { net: 18000, tax: 2340, gross: 20340 },
  ]);
});
const amounts = [
  { net: "100.00", tax: "13.00", gross: "113.00" },
  { net: "180.00", tax: "23.40", gross: "203.40" },
];

it("dates expired, converted and last-day quotes on the business day like the read endpoint (AC2)", async () => {
  const { target, adapter, call } = await start();
  await saveQuote(call, "QT-LATE", { quoteDate: "2026-03-01", validUntil: "2026-03-09" });
  await saveQuote(call, "QT-DONE");
  await convertQuote(call, "QT-DONE", "SO-Q17ZX");
  await saveQuote(call, "QT-LAST", { validUntil: "2026-03-10" });
  const cases = [
    ["QT-LATE", "expired", null],
    ["QT-DONE", "converted", null],
    ["QT-LAST", "open", 0],
  ] as const;
  for (const [quoteId, status, daysToExpiry] of cases) {
    await askInterpret(target, quoteBody(quoteId));
    expect(sentContext(adapter)).toMatchObject({ status, daysToExpiry, businessDay: "2026-03-10" });
    expect((await readQuote(call, quoteId)).status).toBe(status);
  }
});

it("reads the clock once per request: 23:59:59.999 on the last day stays open (AC2)", async () => {
  let calls = 0;
  let counting = false;
  const clock = {
    now() {
      if (!counting) return "2026-03-10T08:00:00.000Z";
      calls += 1;
      return calls === 1 ? "2026-03-10T23:59:59.999Z" : "2026-03-11T00:00:00.000Z";
    },
  };
  const { target, adapter, call } = await start("demo", clock);
  await saveQuote(call, "QT-EDGE", { validUntil: "2026-03-10" });
  counting = true;
  await askInterpret(target, quoteBody("QT-EDGE"));
  expect(calls).toBe(1);
  expect(sentContext(adapter)).toMatchObject({
    status: "open",
    businessDay: "2026-03-10",
    daysToExpiry: 0,
  });
});

it("lists lines 1–10 of a 12-line quote and totals all 12 (AC3)", async () => {
  const { target, adapter, call } = await start();
  const quote = await saveQuote(call, "QT-LONG", { count: 12 });
  await askInterpret(target, quoteBody("QT-LONG"));
  const context = sentContext(adapter);
  expect(context.lines.map((line) => line.lineNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(context).toMatchObject({ lineCount: 12, omittedLines: 2 });
  // Σ n·100 over 1–12 = 7,800.00, less 10 % on the even lines' 4,200.00 = 7,380.00 net.
  expect(context.totals).toEqual({ net: "7380.00", tax: "959.40", gross: "8339.40" });
  const gross = quote.lines.reduce((total, line) => total + line.gross, 0);
  expect(gross).toBe(833940);
});

const contextKeys = [
  "scope",
  "teaching",
  "language",
  "currency",
  "quoteDate",
  "validUntil",
  "businessDay",
  "status",
  "daysToExpiry",
  "priceIncludesTax",
  "rounding",
  "aiFilled",
  "totals",
  "lineCount",
  "lines",
  "omittedLines",
];
const lineKeys = ["lineNo", "quantity", "unitPrice", "discountPercent", "net", "tax", "gross"];
const sorted = (value: object) => Object.keys(value).sort();

it("sends exactly the whitelist and no quote, party, product, tax code or order value (AC4)", async () => {
  const { target, adapter, call } = await start("copilot");
  const quoteId = "QTQ17ZXPRIV";
  const orderId = "SOQ17ZXPRIV";
  for (const converted of [false, true]) {
    if (converted) await convertQuote(call, quoteId, orderId);
    else await saveQuote(call, quoteId);
    const quote = await readQuote(call, quoteId);
    await askInterpret(target, quoteBody(quoteId, {}, { teaching: true, language: "en" }));
    const sent = adapter.sent();
    expect(sorted(sent ?? {})).toEqual(["context", "instruction", "mode", "prompt"]);
    const context = sent?.context as Record<string, unknown> & { lines: object[] };
    expect(sorted(context)).toEqual([...contextKeys].sort());
    expect(context.scope).toBe("tradeQuote");
    expect(sorted(context.totals as object)).toEqual(["gross", "net", "tax"]);
    for (const line of context.lines) expect(sorted(line)).toEqual([...lineKeys].sort());
    const secrets = [
      quoteId,
      ...Object.values(markers),
      quote.commandHash,
      quote.recordedAt,
      ...quote.lines.map((line) => line.lineId),
      ...(converted ? [orderId] : []),
    ];
    expect(quote.orderId).toBe(converted ? orderId : null);
    for (const payload of [JSON.stringify(sent), JSON.stringify(adapter.calls)])
      for (const secret of secrets) expect(payload).not.toContain(secret);
  }
}, 60_000);

it("answers 404 for an unknown or another company's quote and 400 for a bad request (AC5)", async () => {
  const { target, adapter, call } = await start();
  await saveQuote(call, "QT-OWN");
  for (const body of [quoteBody("QT-NOPE"), quoteBody("QT-OWN", {}, { company: "AI" })])
    expect((await target.send("interpret", body)).status).toBe(404);
  for (const body of [
    quoteBody("qt own"),
    quoteBody("QT-OWN", { party: markers.customer }),
    quoteBody("QT-OWN", {}, { lines: [] }),
  ])
    expect((await target.send("interpret", body)).status).toBe(400);
  expect(adapter.calls).toHaveLength(0);
}, 60_000);
