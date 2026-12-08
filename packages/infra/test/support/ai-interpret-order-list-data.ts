import {
  markers,
  purchaseOrder,
  salesOrder,
  type tradeOrderInterpretHarness,
} from "./ai-interpret-trade-order-http.ts";
import {
  labelOrders,
  type OrderListGroup,
  type StoredOrder,
  writeOrders,
} from "./ai-interpret-order-list-http.ts";

// AI-19 (D1026) list fixture in company AI (CNY, scale 2). Posted through the real path, all dated
// 2026-01-10: the default purchase order (party V1; 10 × 10.00 + 4 × 25.00 at 13%) invoiced in
// full then credited 3 on OL1, so partial; sales order SO-ZQ-1101 (2 × 50.00 at 6%) not invoiced;
// sales order SO-ZQ-1102 (300.00 + 100.00 at 6%) invoiced in full and labelled AI-drafted. Written
// directly, in USD on the unique dates 2026-01-23 / 24: one full purchase order and two sales
// orders, one not invoiced and AI-drafted, one partial for party C5.
export const SALES_NONE = "SO-ZQ-1101";
export const SALES_FULL = "SO-ZQ-1102";
export const UNIQUE_DATE = "2026-01-23";
export const usdOrders: readonly StoredOrder[] = [
  {
    orderId: "PO-ZQ-2201",
    side: "AP",
    party: "V1",
    currency: "USD",
    date: UNIQUE_DATE,
    lines: [[5000n, 650n, 5650n]],
    invoicing: "full",
  },
  {
    orderId: "SO-ZQ-2202",
    side: "AR",
    party: markers.party,
    currency: "USD",
    date: UNIQUE_DATE,
    lines: [
      [10000n, 1300n, 11300n],
      [2000n, 260n, 2260n],
    ],
    invoicing: "none",
    ai: true,
  },
  {
    orderId: "SO-ZQ-2203",
    side: "AR",
    party: "C5",
    currency: "USD",
    date: "2026-01-24",
    lines: [[3000n, 390n, 3390n]],
    invoicing: "partial",
  },
];

type Started = Awaited<ReturnType<ReturnType<typeof tradeOrderInterpretHarness>>>;

/** Places, invoices and credits the posted orders, then writes the USD ones. */
export async function seedOrderList({ target, place, invoiceLine, credit }: Started) {
  const purchase = purchaseOrder();
  await place(purchase);
  const first = await invoiceLine(purchase, "OL1", "10");
  await invoiceLine(purchase, "OL2", "4");
  await credit(first, "3");
  await place(salesOrder(SALES_NONE, [["OL1", "2", "50.00"]]));
  const full = salesOrder(SALES_FULL, [
    ["OL1", "1", "300.00"],
    ["OL2", "1", "100.00"],
  ]);
  await place(full);
  await invoiceLine(full, "OL1", "1");
  await invoiceLine(full, "OL2", "1");
  labelOrders(target.filename, [SALES_FULL]);
  writeOrders(target.filename, usdOrders);
}

type Counts = [
  order: number,
  ai: number,
  line: number,
  none: number,
  partial: number,
  full: number,
];
const zero = {
  net: "0.00",
  tax: "0.00",
  gross: "0.00",
  noneGross: "0.00",
  partialGross: "0.00",
  fullGross: "0.00",
};

/** One expected group: counts in order, then the non-zero amounts (every other amount is 0.00). */
export const orderGroup = (
  key: `${"AP" | "AR"} ${string}`,
  [orderCount, aiFilledCount, lineCount, noneCount, partialCount, fullCount]: Counts,
  amounts: Partial<typeof zero>,
): OrderListGroup => {
  const [side, currency] = key.split(" ") as [OrderListGroup["side"], string];
  const counts = { orderCount, aiFilledCount, lineCount, noneCount, partialCount, fullCount };
  return { side, currency, ...counts, ...zero, ...amounts };
};

const totals = (net: string, tax: string, gross: string) => ({ net, tax, gross });

/** The unfiltered groups, hand-checked from the fixture above. */
export const unfilteredGroups = [
  orderGroup("AP CNY", [1, 0, 2, 0, 1, 0], {
    ...totals("200.00", "26.00", "226.00"),
    partialGross: "226.00",
  }),
  orderGroup("AP USD", [1, 0, 1, 0, 0, 1], {
    ...totals("50.00", "6.50", "56.50"),
    fullGross: "56.50",
  }),
  orderGroup("AR CNY", [2, 1, 3, 1, 0, 1], {
    ...totals("500.00", "30.00", "530.00"),
    noneGross: "106.00",
    fullGross: "424.00",
  }),
  orderGroup("AR USD", [2, 1, 3, 1, 1, 0], {
    ...totals("150.00", "19.50", "169.50"),
    noneGross: "135.60",
    partialGross: "33.90",
  }),
] as const;

/** SO-ZQ-2202 alone (USD, not invoiced, AI-drafted) and SO-ZQ-2203 alone (USD, partial). */
export const usdNone = orderGroup("AR USD", [1, 1, 2, 1, 0, 0], {
  ...totals("120.00", "15.60", "135.60"),
  noneGross: "135.60",
});
export const usdPartial = orderGroup("AR USD", [1, 0, 1, 0, 1, 0], {
  ...totals("30.00", "3.90", "33.90"),
  partialGross: "33.90",
});

/** `count` not-invoiced AR orders of `lines` lines each for party C5, currencies round-robin. */
export const arOrders = (count: number, currencies: readonly string[], lines = 1): StoredOrder[] =>
  Array.from({ length: count }, (_order, at) => ({
    orderId: `SO-GEN-${String(at + 1).padStart(3, "0")}`,
    side: "AR",
    party: "C5",
    currency: currencies[at % currencies.length] ?? "CNY",
    date: "2026-01-20",
    lines: Array.from({ length: lines }, () => [1000n, 130n, 1130n] as const),
    invoicing: "none",
  }));
