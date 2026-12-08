import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { quoteInterpretHarness } from "../support/ai-interpret-quote-http.ts";
import {
  quoteListBody,
  quotesIn,
  sentQuoteList,
  writeQuotes,
} from "../support/ai-interpret-quote-list-http.ts";

// AI-20 (D1032) AC 6 over HTTP: bad requests and the 10-currency limit (the accounting currency
// included). The currency reads behind each case are counted in
// ai-interpret-trade-quote-list-reads.test.ts.
const start = quoteInterpretHarness();

it("answers 400 for a page key, a filter or an extra key, without calling AI (AC6)", async () => {
  const { target, adapter } = await start();
  for (const scope of [
    { cursor: "QT-1" },
    { limit: "10" },
    { party: "C1" },
    { status: "open" },
    { extra: true },
  ])
    expect(
      (await target.send("interpret", quoteListBody(scope))).status,
      JSON.stringify(scope),
    ).toBe(400);
  expect(adapter.calls).toHaveLength(0);
}, 60_000);

const foreign = ["AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "NZD", "SGD", "USD"];
const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };

async function withQuotes(currencies: readonly string[]) {
  const started = await start();
  writeQuotes(started.target.filename, quotesIn(currencies));
  return started;
}

it("answers 10 currencies with the accounting one among them (AC6)", async () => {
  const currencies = ["CNY", ...foreign.slice(0, 9)];
  const { target, adapter } = await withQuotes(currencies);
  expect(await askInterpret(target, quoteListBody())).toMatchObject({ status: "answer" });
  expect(sentQuoteList(adapter).groups.map((group) => group.currency)).toEqual(currencies);
});

it("answers 10 foreign currencies without the accounting one (AC6)", async () => {
  const { target, adapter } = await withQuotes(foreign);
  expect(await askInterpret(target, quoteListBody())).toMatchObject({ status: "answer" });
  expect(sentQuoteList(adapter).groups.map((group) => group.currency)).toEqual(foreign);
});

it("refuses 11 currencies as scope_too_large without calling AI (AC6)", async () => {
  const { target, adapter } = await withQuotes(["CNY", ...foreign]);
  expect(await askInterpret(target, quoteListBody())).toEqual(tooLarge);
  expect(adapter.calls).toHaveLength(0);
});
