import { createHash } from "node:crypto";
import type { AiInterpretContext, InterpretClock } from "@erp/core/application";
import { tradeQuotePageSchema } from "@erp/core/contracts/trade-quotes";
import Database from "better-sqlite3";
import type { AiCall } from "./ai-intent.ts";
import { interpretBody } from "./ai-interpret.ts";
import { FIXED_NOW, markers, QF2 } from "./ai-interpret-quote-http.ts";
import type { Call } from "./textbook-http.ts";

// AI-20 (D1032) HTTP helpers for the tradeQuoteList scope in company QF2 (AI-17's harness): the
// request, the sent context, a clock that can be moved, the list endpoint paged to its end,
// per-currency totals of both (exact, as bigint) and a direct writer for quotes the save path
// cannot make cheaply (expired yet converted, foreign currency, huge amounts, AI labels).
type Context = Extract<AiInterpretContext, { scope: "tradeQuoteList" }>;
export type QuoteListGroup = Context["groups"][number];

/** The interpret request for the quote list; `scope` adds keys, `overrides` top-level keys. */
export const quoteListBody = (scope: object = {}, overrides: object = {}) =>
  interpretBody({
    company: QF2,
    month: "2026-03",
    scope: { kind: "tradeQuoteList", ...scope },
    ...overrides,
  });

export const sentQuoteList = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Context;

/** A clock at `now` that `set` moves and that counts its reads. */
export function movableClock(now = FIXED_NOW) {
  let current = now;
  let reads = 0;
  const clock: InterpretClock = {
    now: () => {
      reads += 1;
      return current;
    },
  };
  return {
    clock,
    set: (next: string) => {
      current = next;
    },
    reads: () => reads,
    resetReads: () => {
      reads = 0;
    },
  };
}

/** Every row of the quote list endpoint, two per page so the cursor is exercised. */
export async function listAllQuotes(call: Call) {
  const query = new URLSearchParams({ company: QF2, limit: "2" });
  const items = [];
  for (let cursor: string | null = null; ; ) {
    if (cursor) query.set("cursor", cursor);
    const page = tradeQuotePageSchema.parse(await call("GET", `/api/v1/trade/quotes?${query}`));
    items.push(...page.items);
    cursor = page.nextCursor;
    if (!cursor) return items;
  }
}

type ListedQuote = Awaited<ReturnType<typeof listAllQuotes>>[number];
/** Counts and minor-unit amounts, all as bigint so sums are exact. */
type Totals = Map<string, readonly bigint[]>;

/** Minor units of a decimal string, exactly. */
export const minorOf = (amount: string) => BigInt(amount.replace(".", ""));

function added(totals: Totals, key: string, values: readonly bigint[]) {
  const before = totals.get(key) ?? values.map(() => 0n);
  totals.set(
    key,
    values.map((value, at) => (before[at] ?? 0n) + value),
  );
}

/**
 * From listed rows: "currency" → [quotes, lines, Σ net, Σ tax, Σ gross] and
 * "currency status" → [quotes, Σ gross], amounts in minor units.
 */
export function listQuoteTotals(items: readonly ListedQuote[]): Totals {
  const totals: Totals = new Map();
  for (const { currency, status, lineCount, net, tax, gross } of items) {
    added(totals, currency, [1n, BigInt(lineCount), BigInt(net), BigInt(tax), BigInt(gross)]);
    added(totals, `${currency} ${status}`, [1n, BigInt(gross)]);
  }
  return totals;
}

const statuses = ["open", "expired", "converted"] as const;

/** The same totals from the sent groups; statuses with no quote are left out like the list. */
export function quoteGroupTotals(context: Context): Totals {
  const totals: Totals = new Map();
  for (const group of context.groups) {
    const { currency, net, tax, gross } = group;
    const counts = [group.quoteCount, group.lineCount].map(BigInt);
    totals.set(currency, [...counts, minorOf(net), minorOf(tax), minorOf(gross)]);
    for (const status of statuses) {
      const count = group[`${status}Count`];
      const statusGross = minorOf(group[`${status}Gross`]);
      if (count > 0) totals.set(`${currency} ${status}`, [BigInt(count), statusGross]);
    }
  }
  return totals;
}

export type StoredQuote = {
  quoteId: string;
  currency: string;
  quoteDate: string;
  validUntil: string;
  /** [net, tax, gross] in minor units per line. */
  lines: readonly (readonly [bigint, bigint, bigint])[];
  /** The sales order it was converted to. */
  orderId?: string;
  ai?: boolean;
};

/** `count` open quotes of `lines` lines each, cycling through `currencies` in the order given. */
export const quotesIn = (
  currencies: readonly string[],
  count = currencies.length,
  lines = 1,
): StoredQuote[] =>
  Array.from({ length: count }, (_quote, at) => ({
    quoteId: `QT-CUR-${String(at).padStart(3, "0")}`,
    currency: currencies[at % currencies.length] ?? "CNY",
    quoteDate: "2026-03-01",
    validUntil: "2026-12-31",
    lines: Array.from({ length: lines }, () => [10_000n, 1_300n, 11_300n] as const),
  }));

export const STORED_AT = "2026-03-05T09:41:17.123Z";
/** The command hash written for `quoteId`; distinct per quote so each is a secret of its own. */
export const storedHash = (quoteId: string) => createHash("sha256").update(quoteId).digest("hex");

/**
 * Writes `quotes` straight into `company`'s quote tables for the marker customer, product and tax
 * code (foreign keys off on this connection only), registers their foreign currencies at scale 2,
 * stores their conversions and labels the `ai` ones as AI-drafted. The list needs nothing else.
 */
export function writeQuotes(filename: string, quotes: readonly StoredQuote[], company = QF2) {
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = OFF");
    const at = `'${STORED_AT}'`;
    const currency = db.prepare(
      `INSERT OR IGNORE INTO currencies VALUES('${company}',?,2,1,${at})`,
    );
    const quote = db.prepare(
      `INSERT INTO trade_quotes VALUES('${company}',?,'${markers.customer}',?,?,?,0,'line',?,${at})`,
    );
    const line = db.prepare(
      `INSERT INTO trade_quote_lines VALUES('${company}',?,?,?,'${markers.product}','${markers.taxCode}','1','100','0','0',?,?,?)`,
    );
    const conversion = db.prepare(
      `INSERT INTO trade_quote_conversions VALUES('${company}',?,?,?,${at})`,
    );
    const label = db.prepare(
      `INSERT INTO ai_document_origins VALUES('${company}','tradeQuote',?,${at})`,
    );

    db.transaction(() => {
      for (const stored of quotes) {
        const { quoteId, quoteDate, validUntil, orderId } = stored;
        if (stored.currency !== "CNY") currency.run(stored.currency);
        quote.run(quoteId, stored.currency, quoteDate, validUntil, storedHash(quoteId));
        for (const [index, [net, tax, gross]] of stored.lines.entries())
          line.run(quoteId, `QL${index + 1}`, index + 1, net, tax, gross);
        if (orderId) conversion.run(quoteId, orderId, storedHash(orderId));
        if (stored.ai) label.run(quoteId);
      }
    })();
  } finally {
    db.close();
  }
}
