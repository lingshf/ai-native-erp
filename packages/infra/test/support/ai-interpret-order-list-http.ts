import type { AiInterpretContext } from "@erp/core/application";
import { tradeOrderPageSchema } from "@erp/core/contracts/trade-documents";
import Database from "better-sqlite3";
import type { AiCall } from "./ai-intent.ts";
import { tradeBody, tradeCompany } from "./ai-interpret-trade.ts";
import type { Call } from "./textbook-http.ts";

// AI-19 (D1026) HTTP helpers for the tradeOrderList scope in company AI: the request, the sent
// context, the list endpoint paged to its end, per-group totals of both (exact, as bigint) and a
// direct writer for orders the posting path cannot make cheaply (foreign currency, huge amounts).
export type OrderListFilter = {
  party?: string;
  side?: "AP" | "AR";
  from?: string;
  to?: string;
  invoicing?: "none" | "partial" | "full";
};
type Context = Extract<AiInterpretContext, { scope: "tradeOrderList" }>;
export type OrderListGroup = Context["groups"][number];

/** The interpret request for the order list under `filter`; `overrides` replace top-level keys. */
export const orderListBody = (filter: object = {}, overrides: object = {}) =>
  tradeBody({ kind: "tradeOrderList", ...filter }, overrides);

export const sentOrderList = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Context;

/** Every row of the order list endpoint under `filter`, two per page so the cursor is exercised. */
export async function listAllOrders(call: Call, filter: OrderListFilter = {}) {
  const query = new URLSearchParams({ company: tradeCompany, limit: "2", ...filter });
  const items = [];
  for (let cursor: string | null = null; ; ) {
    if (cursor) query.set("cursor", cursor);
    const page = tradeOrderPageSchema.parse(await call("GET", `/api/v1/trade/orders?${query}`));
    items.push(...page.items);
    cursor = page.nextCursor;
    if (!cursor) return items;
  }
}

type Totals = Map<string, [orders: number, lines: number, net: bigint, tax: bigint, gross: bigint]>;
type ListedOrder = { side: string; currency: string; lineCount: number } & Record<
  "net" | "tax" | "gross",
  number
>;

/** "side currency" → [orders, lines, Σ net, Σ tax, Σ gross] in minor units, from listed rows. */
export function listOrderTotals(items: readonly ListedOrder[]): Totals {
  const totals: Totals = new Map();
  for (const { side, currency, lineCount, net, tax, gross } of items) {
    const [orders, lines, n, t, g] = totals.get(`${side} ${currency}`) ?? [0, 0, 0n, 0n, 0n];
    totals.set(`${side} ${currency}`, [
      orders + 1,
      lines + lineCount,
      n + BigInt(net),
      t + BigInt(tax),
      g + BigInt(gross),
    ]);
  }
  return totals;
}

/** Minor units of a decimal string, exactly. */
export const minorOf = (amount: string) => BigInt(amount.replace(".", ""));

/** The same totals from the sent groups, in their order. */
export const orderGroupTotals = (context: Context): Totals =>
  new Map(
    context.groups.map((group) => [
      `${group.side} ${group.currency}`,
      [
        group.orderCount,
        group.lineCount,
        minorOf(group.net),
        minorOf(group.tax),
        minorOf(group.gross),
      ],
    ]),
  );

const labelSql = (company: string) =>
  `INSERT INTO ai_document_origins VALUES('${company}','tradeOrder',?,'2026-01-15T08:00:00.000Z')`;

export type StoredOrder = {
  orderId: string;
  side: "AP" | "AR";
  party: string;
  currency: string;
  date: string;
  /** [net, tax, gross] in minor units per line. */
  lines: readonly (readonly [bigint, bigint, bigint])[];
  invoicing: "none" | "partial" | "full";
  ai?: boolean;
};

/**
 * Writes `orders` straight into `company`'s order tables (company AI unless given; foreign keys
 * off on this connection only), registers their foreign currencies at scale 2, stores their
 * invoicing status and labels the `ai` ones as AI-drafted. The list read path needs nothing else.
 */
export function writeOrders(
  filename: string,
  orders: readonly StoredOrder[],
  company = tradeCompany,
) {
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = OFF");
    const currency = db.prepare(
      `INSERT OR IGNORE INTO currencies VALUES('${company}',?,2,1,'2026-01-01T00:00:00.000Z')`,
    );
    const order = db.prepare(
      `INSERT INTO trade_orders VALUES('${company}',?,?,?,?,?,0,'line',?,'2026-01-15T08:00:00.000Z')`,
    );
    const line = db.prepare(
      `INSERT INTO trade_order_lines VALUES('${company}',?,?,?,'RENT','VAT','1','100','0','0',?,?,?)`,
    );
    const status = db.prepare(
      `UPDATE trade_order_invoicing SET status=? WHERE company_id='${company}' AND order_id=?`,
    );
    const label = db.prepare(labelSql(company));

    db.transaction(() => {
      for (const stored of orders) {
        if (stored.currency !== "CNY") currency.run(stored.currency);
        const { orderId, side, party, date } = stored;
        order.run(orderId, side, party, stored.currency, date, "b".repeat(64));
        for (const [at, [net, tax, gross]] of stored.lines.entries())
          line.run(orderId, `OL${at + 1}`, at + 1, net, tax, gross);
        status.run(stored.invoicing, orderId);
        if (stored.ai) label.run(orderId);
      }
    })();
  } finally {
    db.close();
  }
}

/** Labels orders made through the posting path as AI-drafted. */
export function labelOrders(filename: string, orderIds: readonly string[]) {
  const db = new Database(filename);
  try {
    const label = db.prepare(labelSql(tradeCompany));

    for (const orderId of orderIds) label.run(orderId);
  } finally {
    db.close();
  }
}
