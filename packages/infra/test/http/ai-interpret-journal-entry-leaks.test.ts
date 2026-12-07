import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { journalBody } from "../support/ai-interpret-journal.ts";
import { journalInterpretHarness, sentContext } from "../support/ai-interpret-journal-http.ts";
import {
  cancelledEventSale,
  foreignInvoice,
  sentinels,
} from "../support/ai-interpret-journal-leaks.ts";
import type { Body } from "../support/textbook-http.ts";

// AI-14 (D981) AC 3 on real values: journals that carry a business event, a correction chain, a
// dimension value and FX details, none of which (nor any id) reaches the adapter's wire payload.
const start = journalInterpretHarness();

it("never sends the chain or event ids, dimension values or FX details a journal carries", async () => {
  const { target, adapter, call } = await start("copilot");
  const event = await cancelledEventSale(target);
  const usd = await foreignInvoice(target);
  const detail = (id: string): Promise<Body> => call("GET", `/api/v1/journals/${id}?company=AI`);
  const sale = await detail(event.sale);
  const chainOutput = sale.chain[0].outputId as string;
  expect(chainOutput).toBe(event.cancel);
  expect(sale.entry.lines.map((line: Body) => line.dimensions[sentinels.dimension])).toContain(
    sentinels.dimensionValue,
  );
  // Posted lines keep no `fx`; the document holds the USD amounts that produced this journal.
  const document = JSON.stringify(await target.tradeDocs.detail("AI", usd.document));
  for (const fx of [usd.journal, sentinels.currency, sentinels.foreignGrossMinor, sentinels.rate])
    expect(document).toContain(fx);

  const wire: unknown[] = [];
  const ask = async (id: string) => {
    await askInterpret(target, journalBody(id));
    wire.push(adapter.sent());
  };
  await ask(event.sale);
  expect(sentContext(adapter)).toMatchObject({
    chain: [{ operation: "reverse", date: "2026-01-16" }],
    chainTotal: 1,
    hasBusinessEvent: true,
  });
  await ask(event.cancel);
  expect(sentContext(adapter)).toMatchObject({
    entry: { role: "reversal" },
    chain: [{ operation: "reverse", date: "2026-01-16" }],
    chainTotal: 1,
    hasBusinessEvent: true,
  });
  await ask(usd.journal);
  expect(sentContext(adapter)).toMatchObject({ currency: "CNY", chain: [], chainTotal: 0 });

  const payloads = [...adapter.calls, ...wire];
  expect(adapter.calls).toHaveLength(3);
  const secrets = [
    ...event.eventIds,
    event.sale,
    event.cancel,
    chainOutput,
    usd.journal,
    usd.document,
    usd.externalInvoice,
    sentinels.dimension,
    sentinels.dimensionValue,
    sentinels.dimensionName,
    sentinels.currency,
    sentinels.rate,
    sentinels.foreignNet,
    sentinels.foreignGrossMinor,
    "EVENT-",
  ];
  for (const payload of payloads.map((sent) => JSON.stringify(sent)))
    for (const secret of secrets) expect(payload).not.toContain(secret);
});
