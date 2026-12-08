import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  DAY,
  type Invoice,
  arInvoices,
  customer,
} from "../support/ai-interpret-invoice-list-data.ts";
import {
  invoiceListHarness,
  listBody,
  sentContext,
} from "../support/ai-interpret-invoice-list-http.ts";

// AI-18 (D1021) AC 3 (one clock read per request) and AC 6 (bad requests and the 10-currency
// limit, the accounting currency included, AR side only) over HTTP.
const start = invoiceListHarness();

it("reads the clock once: an invoice due on D stays not due at D 23:59:59.999 (AC3)", async () => {
  let calls = 0;
  let counting = false;
  const clock = {
    now() {
      if (!counting) return "2026-03-10T08:00:00.000Z";
      calls += 1;
      return calls === 1 ? `${DAY}T23:59:59.999Z` : "2026-03-11T00:00:00.000Z";
    },
  };
  const { target, adapter } = await start("demo", clock);
  counting = true;
  await askInterpret(target, listBody({ side: "AP" }));
  expect(calls).toBe(1);
  const context = sentContext(adapter);
  expect(context.businessDay).toBe(DAY);
  expect(context.groups[0]).toMatchObject({
    currency: "CNY",
    notDue: "100.00",
    overdue1_30: "50.00",
  });
});

it("answers 400 for a bad filter, a page key or an extra key, without calling AI (AC6)", async () => {
  const { target, adapter } = await start();
  for (const scope of [
    { from: "2026-03-02", to: "2026-03-01" },
    { party: "bad code" },
    { side: "XX" },
    { cursor: "1" },
    { limit: "10" },
    { extra: true },
  ])
    expect((await target.send("interpret", listBody(scope))).status, JSON.stringify(scope)).toBe(
      400,
    );
  expect(adapter.calls).toHaveLength(0);
}, 60_000);

const foreign = ["AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "NZD", "SGD", "USD"];
const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };

it("answers 10 currencies with the accounting one among them (AC6)", async () => {
  const currencies = ["CNY", ...foreign.slice(0, 9)];
  const { target, adapter } = await start("demo", undefined, arInvoices(10, currencies));
  expect(await askInterpret(target, listBody())).toMatchObject({ status: "answer" });
  expect(sentContext(adapter).groups.map((group) => group.currency)).toEqual(currencies);
});

it("answers 10 foreign currencies without the accounting one (AC6)", async () => {
  const { target, adapter } = await start("demo", undefined, arInvoices(10, foreign));
  expect(await askInterpret(target, listBody())).toMatchObject({ status: "answer" });
  expect(sentContext(adapter).groups.map((group) => group.currency)).toEqual(foreign);
});

it("refuses 11 currencies as scope_too_large without calling AI (AC6)", async () => {
  const { target, adapter } = await start("demo", undefined, arInvoices(11, ["CNY", ...foreign]));
  expect(await askInterpret(target, listBody())).toEqual(tooLarge);
  expect(adapter.calls).toHaveLength(0);
});

const openAr = (sequence: number, dueDate: string, minor: number): Invoice => ({
  sequence,
  side: "AR",
  party: customer,
  currency: "CNY",
  accountingDate: "2025-11-01",
  dueDate,
  gross: minor,
  status: "open",
  remaining: minor,
});

it("sums amounts exactly past 2^53 minor units, never through a number (AC1)", async () => {
  const rows = [
    openAr(1, "2026-03-03", 5_000_000_000_000_000),
    openAr(2, "2026-03-03", 5_000_000_000_000_001),
  ];
  const { target, adapter } = await start("demo", undefined, rows);
  expect(await askInterpret(target, listBody())).toMatchObject({ status: "answer" });
  expect(sentContext(adapter).groups).toEqual([
    expect.objectContaining({
      invoiceCount: 2,
      gross: "100000000000000.01",
      remaining: "100000000000000.01",
      overdue1_30: "100000000000000.01",
    }),
  ]);
});

it("puts day 90 in 61–90 and days 91 and 92 in 91+ (AC3)", async () => {
  const rows = [
    openAr(1, "2025-12-10", 10000), // D−90
    openAr(2, "2025-12-09", 20000), // D−91
    openAr(3, "2025-12-08", 40000), // D−92
  ];
  const { target, adapter } = await start("demo", undefined, rows);
  expect(await askInterpret(target, listBody())).toMatchObject({ status: "answer" });
  expect(sentContext(adapter).groups).toEqual([
    expect.objectContaining({
      remaining: "700.00",
      notDue: "0.00",
      overdue1_30: "0.00",
      overdue31_60: "0.00",
      overdue61_90: "100.00",
      overdue91Plus: "600.00",
    }),
  ]);
});
