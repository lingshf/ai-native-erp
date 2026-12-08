import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  FIXED_NOW,
  markers,
  quoteInterpretHarness,
  readQuote,
} from "../support/ai-interpret-quote-http.ts";
import {
  CONVERTED_ORDER,
  cnyOnD,
  cnyOnDPlus1,
  D_PLUS_1,
  seedQuoteList,
  UNIQUE_QUOTE_DATE,
  UNIQUE_VALID_UNTIL,
  usdGroup,
} from "../support/ai-interpret-quote-list-data.ts";
import {
  listAllQuotes,
  listQuoteTotals,
  minorOf,
  movableClock,
  type QuoteListGroup,
  quoteGroupTotals,
  quoteListBody,
  STORED_AT,
  type StoredQuote,
  sentQuoteList,
  writeQuotes,
} from "../support/ai-interpret-quote-list-http.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";

// AI-20 (D1032) AC 1, 2, 3, 5 and 8 on the quote fixture of ai-interpret-quote-list-data.ts. Every
// constant is hand-checked from that fixture; every case is also matched to the list endpoint
// paged to its end on the same clock, in exact minor units.
const start = quoteInterpretHarness();

async function seeded(mode: "demo" | "copilot" = "demo") {
  const moving = movableClock();
  const started = await start(mode, moving.clock);
  await seedQuoteList(started);
  return { ...started, moving };
}

const statusSums = (group: QuoteListGroup) => ({
  count: group.openCount + group.expiredCount + group.convertedCount,
  gross: minorOf(group.openGross) + minorOf(group.expiredGross) + minorOf(group.convertedGross),
});

it("sends the per-currency aggregates of the whole list, matching the list endpoint (AC1, AC8)", async () => {
  const { target, adapter, call } = await seeded();
  await expectNoWritesTo(target.filename, async () => {
    const answer = await askInterpret(target, quoteListBody());
    expect(answer).toMatchObject({ status: "answer", text: expect.stringContaining("1,163.90") });
  });
  const context = sentQuoteList(adapter);
  expect(context).toEqual({
    scope: "tradeQuoteList",
    teaching: false,
    language: "zh",
    businessDay: "2026-03-10",
    quoteCount: 6,
    groups: [cnyOnD, usdGroup],
  });
  expect(cnyOnD.aiFilledCount).toBeGreaterThan(0);
  expect(cnyOnD.aiFilledCount).toBeLessThan(cnyOnD.quoteCount);
  for (const group of context.groups)
    expect(statusSums(group)).toEqual({ count: group.quoteCount, gross: minorOf(group.gross) });
  expect(quoteGroupTotals(context)).toEqual(listQuoteTotals(await listAllQuotes(call)));
}, 60_000);

it("dates the statuses on the business day like the list endpoint, D and D + 1 (AC2)", async () => {
  const { target, adapter, call, moving } = await seeded();
  const listed = await listAllQuotes(call);
  const statusOf = (quoteId: string) => listed.find((row) => row.quoteId === quoteId)?.status;
  expect(["QT-Q20A", "QT-Q20B", "QT-Q20C", "QT-Q20D"].map(statusOf)).toEqual([
    "open",
    "expired",
    "open",
    "converted",
  ]);
  await askInterpret(target, quoteListBody());
  expect(sentQuoteList(adapter)).toMatchObject({
    businessDay: "2026-03-10",
    groups: [cnyOnD, usdGroup],
  });
  expect(quoteGroupTotals(sentQuoteList(adapter))).toEqual(listQuoteTotals(listed));

  moving.set(D_PLUS_1);
  await askInterpret(target, quoteListBody());
  expect(sentQuoteList(adapter)).toMatchObject({
    businessDay: "2026-03-11",
    groups: [cnyOnDPlus1, usdGroup],
  });
  const nextDay = await listAllQuotes(call);
  expect(nextDay.find((row) => row.quoteId === "QT-Q20A")?.status).toBe("expired");
  expect(quoteGroupTotals(sentQuoteList(adapter))).toEqual(listQuoteTotals(nextDay));
}, 60_000);

it("reads the clock exactly once per interpretation (AC3)", async () => {
  const { target, adapter, moving } = await seeded();
  moving.resetReads();
  await askInterpret(target, quoteListBody());
  expect(moving.reads()).toBe(1);
  expect(sentQuoteList(adapter).businessDay).toBe(FIXED_NOW.slice(0, 10));
}, 60_000);

const sorted = (value: object) => Object.keys(value).sort();
const contextKeys = ["businessDay", "groups", "language", "quoteCount", "scope", "teaching"];
const groupKeys = sorted(cnyOnD);

it("sends exactly the whitelist and no quote, order, customer, product or date (AC5)", async () => {
  const { target, adapter, call } = await seeded("copilot");
  const rows = await listAllQuotes(call);
  const details = await Promise.all(rows.map((row) => readQuote(call, row.quoteId)));
  expect(rows.map((row) => row.orderId)).toContain(CONVERTED_ORDER);
  const secrets = [
    ...Object.values(markers),
    ...rows.flatMap((row) => [row.quoteId, row.recordedAt, row.orderId ?? row.quoteId]),
    ...details.map((detail) => detail.commandHash),
    STORED_AT,
    UNIQUE_QUOTE_DATE,
    UNIQUE_VALID_UNTIL,
  ];
  await askInterpret(target, quoteListBody({}, { teaching: true, language: "en" }));
  const sent = adapter.sent();
  expect(sorted(sent ?? {})).toEqual(["context", "instruction", "mode", "prompt"]);
  const context = sent?.context as Record<string, unknown> & { groups: object[] };
  expect(sorted(context)).toEqual(contextKeys);
  expect(context.scope).toBe("tradeQuoteList");
  for (const group of context.groups) expect(sorted(group)).toEqual(groupKeys);
  for (const payload of [JSON.stringify(sent), JSON.stringify(adapter.calls)])
    for (const secret of secrets) expect(payload, secret).not.toContain(secret);
  // QT-Q20U is the only USD quote: its group carries its amounts as they are.
  const usd = rows.filter((row) => row.currency === "USD");
  expect(usd.map((row) => [row.gross, row.status])).toEqual([[113_000, "open"]]);
  expect(context.groups).toContainEqual(
    expect.objectContaining({ currency: "USD", gross: "1130.00", openGross: "1130.00" }),
  );
}, 120_000);

const decimal = (minor: bigint) => `${minor / 100n}.${(minor % 100n).toString().padStart(2, "0")}`;

it("sums amounts exactly past 2^53 minor units, never through a number (AC1)", async () => {
  const { target, adapter } = await start();
  const tax = 1_000_000_000_000_000n;
  const huge = (quoteId: string, gross: bigint, validUntil: string, orderId?: string) =>
    ({
      quoteId,
      currency: "CNY",
      quoteDate: "2026-03-01",
      validUntil,
      lines: [[gross - tax, tax, gross]],
      orderId,
    }) as StoredQuote;
  const quotes = [
    huge("QT-BIG-1", 5_000_000_000_000_000n, "2026-12-31"),
    huge("QT-BIG-2", 5_000_000_000_000_001n, "2026-03-09"),
    huge("QT-BIG-3", 3_000_000_000_000_003n, "2026-12-31", "SO-BIG-3"),
  ];
  writeQuotes(target.filename, quotes);
  await askInterpret(target, quoteListBody());
  const grossOf = (index: number) => quotes[index]?.lines[0]?.[2] ?? 0n;
  const total = grossOf(0) + grossOf(1) + grossOf(2);
  expect(total > BigInt(Number.MAX_SAFE_INTEGER) + 1n).toBe(true);
  expect(sentQuoteList(adapter).groups).toEqual([
    expect.objectContaining({
      quoteCount: 3,
      gross: decimal(total),
      net: decimal(total - 3n * tax),
      tax: decimal(3n * tax),
      openGross: decimal(grossOf(0)),
      expiredGross: decimal(grossOf(1)),
      convertedGross: decimal(grossOf(2)),
    }),
  ]);
}, 60_000);
