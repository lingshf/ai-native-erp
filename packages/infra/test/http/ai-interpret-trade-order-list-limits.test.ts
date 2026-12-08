import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { arOrders } from "../support/ai-interpret-order-list-data.ts";
import {
  orderListBody,
  sentOrderList,
  writeOrders,
} from "../support/ai-interpret-order-list-http.ts";
import { tradeOrderInterpretHarness } from "../support/ai-interpret-trade-order-http.ts";

// AI-19 (D1026) AC 6 over HTTP: bad requests and the 10-currency limit (the accounting currency
// included, AR side only). The currency reads behind each case are counted in
// ai-interpret-trade-order-list-reads.test.ts.
const start = tradeOrderInterpretHarness();

it("answers 400 for a bad filter, a page key or an extra key, without calling AI (AC6)", async () => {
  const { target, adapter } = await start();
  for (const scope of [
    { from: "2026-03-02", to: "2026-03-01" },
    { party: "bad code" },
    { side: "XX" },
    { invoicing: "half" },
    { cursor: "SO-1" },
    { limit: "10" },
    { extra: true },
  ])
    expect(
      (await target.send("interpret", orderListBody(scope))).status,
      JSON.stringify(scope),
    ).toBe(400);
  expect(adapter.calls).toHaveLength(0);
}, 60_000);

const foreign = ["AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "NZD", "SGD", "USD"];
const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };

async function withOrders(currencies: readonly string[]) {
  const started = await start();
  writeOrders(started.target.filename, arOrders(currencies.length, currencies));
  return started;
}

it("answers 10 currencies with the accounting one among them (AC6)", async () => {
  const currencies = ["CNY", ...foreign.slice(0, 9)];
  const { target, adapter } = await withOrders(currencies);
  expect(await askInterpret(target, orderListBody())).toMatchObject({ status: "answer" });
  expect(sentOrderList(adapter).groups.map((group) => group.currency)).toEqual(currencies);
});

it("answers 10 foreign currencies without the accounting one (AC6)", async () => {
  const { target, adapter } = await withOrders(foreign);
  expect(await askInterpret(target, orderListBody())).toMatchObject({ status: "answer" });
  expect(sentOrderList(adapter).groups.map((group) => group.currency)).toEqual(foreign);
});

it("refuses 11 currencies as scope_too_large without calling AI (AC6)", async () => {
  const { target, adapter } = await withOrders(["CNY", ...foreign]);
  expect(await askInterpret(target, orderListBody())).toEqual(tooLarge);
  expect(adapter.calls).toHaveLength(0);
});
