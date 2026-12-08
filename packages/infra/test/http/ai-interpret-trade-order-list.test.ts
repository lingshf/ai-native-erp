import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  markers,
  storedSecrets,
  tradeOrderInterpretHarness,
} from "../support/ai-interpret-trade-order-http.ts";
import {
  orderGroup,
  seedOrderList,
  UNIQUE_DATE,
  unfilteredGroups,
  usdNone,
  usdOrders,
  usdPartial,
} from "../support/ai-interpret-order-list-data.ts";
import {
  listAllOrders,
  listOrderTotals,
  minorOf,
  type OrderListFilter,
  type OrderListGroup,
  orderGroupTotals,
  orderListBody,
  sentOrderList,
  type StoredOrder,
  writeOrders,
} from "../support/ai-interpret-order-list-http.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { httpCall } from "../support/textbook-http.ts";

// AI-19 (D1026) AC 1, 2, 3, 5 and 8 on the order fixture of ai-interpret-order-list-data.ts. Every
// constant is hand-checked from that fixture; every case is also matched to the list endpoint
// paged to its end under the same filter, in exact minor units.
const start = tradeOrderInterpretHarness();
const [apCny, apUsd, arCny, arUsd] = unfilteredGroups;

async function seeded(mode: "demo" | "copilot" = "demo") {
  const started = await start(mode);
  await seedOrderList(started);
  return { ...started, call: httpCall(started.target.base) };
}

const statusSums = (group: OrderListGroup) => ({
  count: group.noneCount + group.partialCount + group.fullCount,
  gross: minorOf(group.noneGross) + minorOf(group.partialGross) + minorOf(group.fullGross),
});

it("sends the side × currency aggregates of the whole list, matching the list endpoint (AC1, AC8)", async () => {
  const { target, adapter, call } = await seeded();
  await expectNoWritesTo(target.filename, async () => {
    const answer = await askInterpret(target, orderListBody());
    expect(answer).toMatchObject({ status: "answer", text: expect.stringContaining("530.00") });
  });
  const context = sentOrderList(adapter);
  expect(context).toEqual({
    scope: "tradeOrderList",
    teaching: false,
    language: "zh",
    filter: { side: null, from: null, to: null, invoicing: null, partyFiltered: false },
    orderCount: 6,
    groups: unfilteredGroups,
  });
  expect(arCny.aiFilledCount).toBeGreaterThan(0);
  expect(arCny.aiFilledCount).toBeLessThan(arCny.orderCount);
  for (const group of context.groups)
    expect(statusSums(group)).toEqual({ count: group.orderCount, gross: minorOf(group.gross) });
  expect(orderGroupTotals(context)).toEqual(listOrderTotals(await listAllOrders(call)));
}, 60_000);

const filterCases: [string, OrderListFilter, readonly OrderListGroup[]][] = [
  ["party", { party: markers.party }, [arCny, usdNone]],
  ["side", { side: "AR" }, [arCny, arUsd]],
  ["from", { from: "2026-01-15" }, [apUsd, arUsd]],
  ["to", { to: "2026-01-10" }, [apCny, arCny]],
  [
    "invoicing without party",
    { invoicing: "none" },
    [
      orderGroup("AR CNY", [1, 0, 1, 1, 0, 0], {
        net: "100.00",
        tax: "6.00",
        gross: "106.00",
        noneGross: "106.00",
      }),
      usdNone,
    ],
  ],
  ["invoicing + party", { invoicing: "partial", party: "C5" }, [usdPartial]],
  [
    "side + dates + party",
    { side: "AR", from: "2026-01-01", to: "2026-01-31", party: markers.party },
    [arCny, usdNone],
  ],
];

it("reads the same rows as the list endpoint under each filter, alone and combined (AC2)", async () => {
  const { target, adapter, call } = await seeded();
  for (const [name, filter, groups] of filterCases) {
    await askInterpret(target, orderListBody(filter));
    const context = sentOrderList(adapter);
    expect(context.groups, name).toEqual(groups);
    expect(context.filter, name).toEqual({
      side: filter.side ?? null,
      from: filter.from ?? null,
      to: filter.to ?? null,
      invoicing: filter.invoicing ?? null,
      partyFiltered: filter.party !== undefined,
    });
    expect(orderGroupTotals(context), name).toEqual(
      listOrderTotals(await listAllOrders(call, filter)),
    );
    if (filter.party)
      expect(JSON.stringify(adapter.calls.at(-1)), name).not.toContain(filter.party);
  }
  const unknown = await target.send("interpret", orderListBody({ party: "ZZ9UNKNOWN" }));
  expect(unknown.status).toBe(200);
  expect(sentOrderList(adapter)).toMatchObject({ orderCount: 0, groups: [] });
  expect(await listAllOrders(call, { party: "ZZ9UNKNOWN" })).toEqual([]);
}, 120_000);

it("never reads the clock and sends no business day (AC3)", async () => {
  let calls = 0;
  const { target, adapter } = await start("demo", {
    now: () => {
      calls += 1;
      return "2026-02-10T12:00:00.000Z";
    },
  });
  calls = 0;
  await askInterpret(target, orderListBody());
  expect(calls).toBe(0);
  expect(sentOrderList(adapter)).not.toHaveProperty("businessDay");
});

const sorted = (value: object) => Object.keys(value).sort();
const contextKeys = ["filter", "groups", "language", "orderCount", "scope", "teaching"];
const filterKeys = ["from", "invoicing", "partyFiltered", "side", "to"];
const groupKeys = sorted(apCny);

it("sends exactly the whitelist and no order number, party, product or date (AC5)", async () => {
  const { target, adapter, call } = await seeded("copilot");
  const rows = await listAllOrders(call);
  const secrets = [
    ...Object.values(markers),
    ...rows.flatMap((row) => [row.orderId, row.commandHash, row.recordedAt]),
    ...storedSecrets(target.filename),
    UNIQUE_DATE,
  ];
  expect(rows.map((row) => row.orderDate)).toContain(UNIQUE_DATE);
  for (const filter of [{}, { party: markers.party }]) {
    await askInterpret(target, orderListBody(filter, { teaching: true, language: "en" }));
    const sent = adapter.sent();
    expect(sorted(sent ?? {})).toEqual(["context", "instruction", "mode", "prompt"]);
    const context = sent?.context as Record<string, unknown> & { filter: object; groups: object[] };
    expect(sorted(context)).toEqual(contextKeys);
    expect(context.scope).toBe("tradeOrderList");
    expect(sorted(context.filter)).toEqual(filterKeys);
    for (const group of context.groups) expect(sorted(group)).toEqual(groupKeys);
    for (const payload of [JSON.stringify(sent), JSON.stringify(adapter.calls)])
      for (const secret of secrets) expect(payload, secret).not.toContain(secret);
  }
  // SO-ZQ-2203 is a group of its own under this filter: its amounts are sent as they are.
  await askInterpret(target, orderListBody({ invoicing: "partial", party: "C5" }));
  const single = rows.filter((row) => row.party === "C5" && row.invoicing === "partial");
  expect(single.map((row) => row.gross)).toEqual([3390]);
  expect(sentOrderList(adapter).groups).toEqual([
    expect.objectContaining({ gross: "33.90", partialGross: "33.90" }),
  ]);
  for (const secret of secrets) expect(JSON.stringify(adapter.sent())).not.toContain(secret);
}, 120_000);

const decimal = (minor: bigint) => `${minor / 100n}.${(minor % 100n).toString().padStart(2, "0")}`;

it("sums amounts exactly past 2^53 minor units, never through a number (AC1)", async () => {
  const { target, adapter } = await start();
  const huge = (orderId: string, gross: bigint, invoicing: StoredOrder["invoicing"]) => {
    const tax = 1_000_000_000_000_000n;
    const line = [gross - tax, tax, gross] as const;
    return { ...usdOrders[2], orderId, currency: "CNY", invoicing, lines: [line] } as StoredOrder;
  };
  const orders = [
    huge("SO-BIG-1", 5_000_000_000_000_000n, "none"),
    huge("SO-BIG-2", 5_000_000_000_000_001n, "partial"),
    huge("SO-BIG-3", 3_000_000_000_000_003n, "full"),
  ];
  writeOrders(target.filename, orders);
  await askInterpret(target, orderListBody());
  const grossOf = (index: number) => orders[index]?.lines[0]?.[2] ?? 0n;
  const total = grossOf(0) + grossOf(1) + grossOf(2);
  expect(total > BigInt(Number.MAX_SAFE_INTEGER) + 1n).toBe(true);
  expect(sentOrderList(adapter).groups).toEqual([
    expect.objectContaining({
      orderCount: 3,
      gross: decimal(total),
      net: decimal(total - 3_000_000_000_000_000n),
      noneGross: decimal(grossOf(0)),
      partialGross: decimal(grossOf(1)),
      fullGross: decimal(grossOf(2)),
    }),
  ]);
});
