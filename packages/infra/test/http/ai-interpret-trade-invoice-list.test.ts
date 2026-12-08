import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  DAY,
  customer,
  group,
  orderId,
  vendor,
} from "../support/ai-interpret-invoice-list-data.ts";
import {
  type ListFilter,
  groupTotals,
  invoiceListHarness,
  listAll,
  listBody,
  listTotals,
  sentContext,
} from "../support/ai-interpret-invoice-list-http.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";

// AI-18 (D1021) AC 1, 2, 5 and 8 on the twelve invoices of ai-interpret-invoice-list-data.ts under
// the fixed clock 2026-03-10T12:00Z. Every constant is hand-checked from that table; every case
// is also matched to the list endpoint paged to its end under the same filter.
const start = invoiceListHarness();
const ap = (...groups: ReturnType<typeof group>[]) => groups;

const unfiltered = ap(
  group("AP CNY", [4, 0, 2, 1, 1], {
    gross: "1000.00",
    cancelledGross: "400.00",
    remaining: "150.00",
    notDue: "100.00",
    overdue1_30: "50.00",
  }),
  group("AP USD", [1, 0, 1, 0, 0], { gross: "70.00", remaining: "70.00", overdue1_30: "70.00" }),
  group("AR CNY", [5, 1, 4, 1, 0], {
    gross: "1250.00",
    remaining: "573.45",
    overdue31_60: "150.00",
    overdue61_90: "300.00",
    overdue91Plus: "123.45",
  }),
  group("AR USD", [2, 0, 1, 0, 1], {
    gross: "200.00",
    cancelledGross: "80.00",
    remaining: "120.00",
    overdue31_60: "120.00",
  }),
);

const minor = (amount: string) => BigInt(amount.replace(".", ""));
const buckets = ["notDue", "overdue1_30", "overdue31_60", "overdue61_90", "overdue91Plus"] as const;

it("sends the side × currency aggregates of the whole list, matching the list endpoint (AC1, AC8)", async () => {
  const { target, adapter, call } = await start();
  await expectNoWritesTo(target.filename, async () => {
    const answer = await askInterpret(target, listBody());
    expect(answer).toMatchObject({ status: "answer", text: expect.stringContaining("1,250.00") });
  });
  const context = sentContext(adapter);
  expect(context).toEqual({
    scope: "tradeInvoiceList",
    teaching: false,
    language: "zh",
    businessDay: DAY,
    filter: { side: null, from: null, to: null, partyFiltered: false },
    invoiceCount: 12,
    groups: unfiltered,
  });
  for (const row of context.groups) {
    const split = buckets.reduce((total, bucket) => total + minor(row[bucket]), 0n);
    expect(split).toBe(minor(row.remaining));
    expect(row.openCount + row.settledCount + row.cancelledCount).toBe(row.invoiceCount);
  }
  expect(groupTotals(context)).toEqual(listTotals(await listAll(call)));
});

const fromParty = group("AR CNY", [1, 0, 1, 0, 0], {
  gross: "50.00",
  remaining: "50.00",
  overdue61_90: "50.00",
});
const filterCases: [string, ListFilter, ReturnType<typeof group>[]][] = [
  [
    "party",
    { party: vendor },
    [unfiltered[0], unfiltered[1], fromParty] as ReturnType<typeof group>[],
  ],
  ["side", { side: "AR" }, [unfiltered[2], unfiltered[3]] as ReturnType<typeof group>[]],
  [
    "from",
    { from: "2026-02-01" },
    ap(
      group("AP CNY", [1, 0, 1, 0, 0], { gross: "100.00", remaining: "100.00", notDue: "100.00" }),
      unfiltered[1] as ReturnType<typeof group>,
      group("AR CNY", [1, 0, 0, 1, 0], { gross: "450.00" }),
      group("AR USD", [1, 0, 0, 0, 1], { gross: "80.00", cancelledGross: "80.00" }),
    ),
  ],
  [
    "to",
    { to: "2025-12-31" },
    ap(
      group("AR CNY", [3, 0, 3, 0, 0], {
        gross: "650.00",
        remaining: "423.45",
        overdue61_90: "300.00",
        overdue91Plus: "123.45",
      }),
      group("AR USD", [1, 0, 1, 0, 0], {
        gross: "120.00",
        remaining: "120.00",
        overdue31_60: "120.00",
      }),
    ),
  ],
  [
    "side + dates + party",
    { side: "AR", from: "2025-12-01", to: "2026-01-31", party: customer },
    ap(
      group("AR CNY", [2, 1, 2, 0, 0], {
        gross: "400.00",
        remaining: "400.00",
        overdue31_60: "150.00",
        overdue61_90: "250.00",
      }),
      group("AR USD", [1, 0, 1, 0, 0], {
        gross: "120.00",
        remaining: "120.00",
        overdue31_60: "120.00",
      }),
    ),
  ],
];

it("reads the same rows as the list endpoint under each filter, alone and combined (AC2)", async () => {
  const { target, adapter, call } = await start();
  for (const [name, filter, groups] of filterCases) {
    await askInterpret(target, listBody(filter));
    const context = sentContext(adapter);
    expect(context.groups, name).toEqual(groups);
    expect(context.filter, name).toEqual({
      side: filter.side ?? null,
      from: filter.from ?? null,
      to: filter.to ?? null,
      partyFiltered: filter.party !== undefined,
    });
    expect(groupTotals(context), name).toEqual(listTotals(await listAll(call, filter)));
    if (filter.party)
      expect(JSON.stringify(adapter.calls.at(-1)), name).not.toContain(filter.party);
  }
  await askInterpret(target, listBody({ party: "ZZ9UNKNOWN" }));
  expect(sentContext(adapter)).toMatchObject({ invoiceCount: 0, groups: [] });
  expect(await listAll(call, { party: "ZZ9UNKNOWN" })).toEqual([]);
}, 60_000);

const sorted = (value: object) => Object.keys(value).sort();
const contextKeys = [
  "businessDay",
  "filter",
  "groups",
  "invoiceCount",
  "language",
  "scope",
  "teaching",
];
const groupKeys = Object.keys(unfiltered[0] ?? {}).sort();

it("sends exactly the whitelist and no document number, id, party or order (AC5)", async () => {
  const { target, adapter, call } = await start("copilot");
  const rows = await listAll(call);
  const secrets = [
    vendor,
    customer,
    `Fictional ${vendor}`,
    `Fictional ${customer}`,
    orderId,
    ...rows.flatMap((item) => [
      item.documentId,
      item.externalNo,
      item.journalId,
      item.orderId ?? orderId,
    ]),
  ];
  expect(rows.some((item) => item.orderId === orderId)).toBe(true);
  for (const filter of [{}, { party: vendor }]) {
    await askInterpret(target, listBody(filter, { teaching: true, language: "en" }));
    const sent = adapter.sent();
    expect(sorted(sent ?? {})).toEqual(["context", "instruction", "mode", "prompt"]);
    const context = sent?.context as Record<string, unknown> & { filter: object; groups: object[] };
    expect(sorted(context)).toEqual(contextKeys);
    expect(context.scope).toBe("tradeInvoiceList");
    expect(sorted(context.filter)).toEqual(["from", "partyFiltered", "side", "to"]);
    for (const row of context.groups) expect(sorted(row)).toEqual(groupKeys);
    for (const payload of [JSON.stringify(sent), JSON.stringify(adapter.calls)])
      for (const secret of secrets) expect(payload).not.toContain(secret);
  }
  // The vendor's one AR invoice is a group of its own: its amounts are sent as they are.
  const single = rows.filter((item) => item.party === vendor && item.side === "AR");
  expect(single.map((item) => item.gross)).toEqual([5000]);
  expect(sentContext(adapter).groups.at(-1)).toEqual(fromParty);
}, 60_000);
