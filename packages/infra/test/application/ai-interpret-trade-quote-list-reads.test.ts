// AI-20 (D1032) AC4, counted in two layers on real SQLite. Repository calls: the scope reads the
// company once, the summary once and each distinct foreign currency once (none past 10). SQL
// statements: the summary call executes exactly one statement, and the whole read's statement
// count follows the currency count only, never the quote or line count. The plan reaches the
// quotes, their conversions and lines by primary key, and the list page statement is unchanged.
import Database from "better-sqlite3";
import { expect, it } from "vitest";
import { readInterpretContext } from "@erp/core/application";
import { tradeQuoteListSummaryStatement } from "../../src/storage/trade-quote-list-summary.ts";
import { quotePageSql } from "../../src/storage/trade-quotes.ts";
import {
  quotesIn,
  type StoredQuote,
  writeQuotes,
} from "../support/ai-interpret-quote-list-http.ts";
import { countedRead, migratedLedgers } from "../support/interpret-read-counting.ts";

const COMPANY = "QL20";
const migrated = migratedLedgers("erp-ai20-reads-");

/** A migrated ledger with company QL20 (CNY, scale 2) holding just `quotes`. */
const ledger = (quotes: readonly StoredQuote[]) =>
  migrated(COMPANY, (filename) => writeQuotes(filename, quotes, COMPANY));

const input = {
  company: COMPANY,
  month: "2026-03",
  scope: { kind: "tradeQuoteList" as const },
  teaching: false,
  language: "en" as const,
};

async function readsFor(filename: string) {
  const clock = { now: () => "2026-03-10T12:00:00.000Z" };
  const { result: context, ...counts } = await countedRead(
    filename,
    "tradeQuoteListSummary",
    (repo) => readInterpretContext(repo, input, clock),
  );
  if (context.scope !== "tradeQuoteList") throw new TypeError(context.scope);
  return { ...counts, context };
}

const scopeReads = (k: number) => [
  "company",
  "tradeQuoteListSummary",
  ...Array(k).fill("currency"),
];
const foreign = ["AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "NZD", "SGD", "USD"];

it("reads the company, the summary and each distinct foreign currency once (AC4)", async () => {
  const cases: [string, readonly StoredQuote[], number][] = [
    ["CNY only", quotesIn(["CNY"], 3), 0],
    ["one foreign", quotesIn(["CNY", "USD"], 4), 1],
    ["ten foreign, no CNY", quotesIn(foreign), 10],
  ];
  for (const [name, quotes, k] of cases) {
    const reads = await readsFor(await ledger(quotes));
    expect(reads.calls, name).toEqual(scopeReads(k));
    expect(reads.perSummary, name).toBe(1);
  }
}, 120_000);

it("stops before any currency read past 10 currencies (AC4)", async () => {
  const reads = await readsFor(await ledger(quotesIn(["CNY", ...foreign])));
  expect(reads.calls).toEqual(scopeReads(0));
  expect(reads.context.groups).toHaveLength(11);
}, 60_000);

it("executes the same statements for 1 quote of 1 line and 50 quotes of 20 lines (AC4)", async () => {
  const one = await readsFor(await ledger(quotesIn(["USD"])));
  const many = await readsFor(await ledger(quotesIn(["USD"], 50, 20)));
  expect(one.context).toMatchObject({ quoteCount: 1, groups: [{ lineCount: 1 }] });
  expect(many.context).toMatchObject({ quoteCount: 50, groups: [{ lineCount: 1000 }] });
  expect(many.statements).toBe(one.statements);
  expect(many.calls).toEqual(one.calls);
}, 60_000);

function planOf(filename: string) {
  const statement = tradeQuoteListSummaryStatement(COMPANY, "2026-03-10");
  const db = new Database(filename, { readonly: true });
  try {
    const rows = db.prepare(`EXPLAIN QUERY PLAN ${statement.sql}`).all(...statement.values);
    return (rows as { detail: string }[]).map((row) => row.detail).join("\n");
  } finally {
    db.close();
  }
}

it("walks quotes by primary key like the list page, then conversions and lines (AC4)", async () => {
  const plan = planOf(await ledger(quotesIn(["CNY", "USD"], 6, 3)));
  const searches = plan.split("\n").filter((line) => line.startsWith("SEARCH"));
  expect(searches[0]).toBe("SEARCH q USING PRIMARY KEY (company_id=? AND quote_id>?)");
  expect(plan).toMatch(/SEARCH c USING PRIMARY KEY \(company_id=\? AND quote_id=\?\)/);
  expect(plan).toMatch(/SEARCH l USING PRIMARY KEY \(company_id=\? AND quote_id=\?\)/);
  expect(plan).not.toMatch(/SCAN (q|c|l)\b/);
}, 60_000);

it("keeps the list page statement word for word (AC4)", () => {
  expect(quotePageSql).toBe(
    "SELECT q.*,c.order_id,EXISTS(SELECT 1 FROM ai_document_origins ao WHERE ao.company_id=q.company_id AND ao.document_kind='tradeQuote' AND ao.document_id=q.quote_id) AS ai_filled,count(*) AS line_count,sum(l.net_minor) AS net_minor,sum(l.tax_minor) AS tax_minor,sum(l.gross_minor) AS gross_minor FROM trade_quotes q LEFT JOIN trade_quote_conversions c ON c.company_id=q.company_id AND c.quote_id=q.quote_id JOIN trade_quote_lines l ON l.company_id=q.company_id AND l.quote_id=q.quote_id WHERE q.company_id=? AND q.quote_id>? GROUP BY q.quote_id ORDER BY q.quote_id LIMIT ?",
  );
});
