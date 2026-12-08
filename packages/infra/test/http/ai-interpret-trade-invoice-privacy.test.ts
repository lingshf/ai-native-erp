import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  copyAsOpeningItem,
  invoiceBody,
  invoiceInterpretHarness,
} from "../support/ai-interpret-invoice-http.ts";
import {
  invoiceMarkers,
  markerInvoice,
  markerLine,
} from "../support/ai-interpret-invoice-markers.ts";

// AI-21 (D1038) AC 4 and 5 on company AI: the adapter receives exactly the whitelist and none of the
// marker masters, numbers or generated ids; unknown, foreign and opening items are 404 and malformed
// requests 400, both before any model call.
const start = invoiceInterpretHarness();

const contextKeys = [
  "scope",
  "teaching",
  "language",
  "side",
  "currency",
  "accountingDate",
  "documentDate",
  "dueDate",
  "discountDate",
  "discountPercent",
  "businessDay",
  "status",
  "overdueDays",
  "poMatch",
  "fromOrder",
  "aiFilled",
  "totals",
  "remaining",
  "settlements",
  "actions",
  "lineCount",
  "lines",
  "omittedLines",
];
const lineKeys = [
  "lineNo",
  "quantity",
  "unitPrice",
  "discountPercent",
  "ratePercent",
  "net",
  "tax",
  "gross",
];
const sorted = (value: object) => Object.keys(value).sort();
/** Every id, timestamp, fingerprint and source reference the read endpoint returns. */
const generated = (detail: unknown) =>
  JSON.stringify(detail).match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{4}-\d\d-\d\dT[\d:.]+Z|[0-9a-f]{64}|TRADE-[A-Z-]+:[^"]+/gu,
  ) ?? [];

it("sends exactly the whitelist and no number, party, product, tax code, dimension or id (AC4)", async () => {
  const { target, adapter, post, read, settle, credit, saveOrder } = await start("copilot");
  await saveOrder();
  const { dimension, dimensionValue, exceptionReason } = invoiceMarkers;
  const fromOrder = await post(
    markerInvoice(
      "2026-01-30",
      [
        {
          ...markerLine(1, "3", "110.00"),
          orderLineId: "OL1",
          dimensions: { [dimension]: dimensionValue },
        },
      ],
      {
        orderId: invoiceMarkers.order,
        externalInvoice: invoiceMarkers.externalInvoice,
        matchingException: { confirmed: true, reason: exceptionReason },
      },
    ),
  );
  const adjusted = await post(markerInvoice("2026-01-30"));
  await settle("2026-02-05", { [adjusted]: 20000 }, true);
  await credit("2026-02-10", adjusted, "LI21ZX2", "1");
  for (const [documentId, poMatch] of [
    [fromOrder, "exception"],
    [adjusted, "notApplicable"],
  ] as const) {
    await askInterpret(target, invoiceBody(documentId, {}, { teaching: true, language: "en" }));
    const sent = adapter.sent();
    expect(sorted(sent ?? {})).toEqual(["context", "instruction", "mode", "prompt"]);
    const context = sent?.context as Record<string, Record<string, object>> & { lines: object[] };
    expect(sorted(context)).toEqual([...contextKeys].sort());
    expect(context).toMatchObject({ scope: "tradeInvoice", poMatch });
    expect(sorted(context.totals)).toEqual(["gross", "net", "tax"]);
    expect(sorted(context.remaining)).toEqual(["gross", "net", "tax"]);
    expect(sorted(context.settlements)).toEqual(["cash", "count", "discount", "gross"]);
    expect(sorted(context.actions)).toEqual(["advance", "apply", "cancel", "credit", "reverse"]);
    for (const total of Object.values(context.actions))
      expect(sorted(total)).toEqual(["count", "gross"]);
    for (const line of context.lines) expect(sorted(line)).toEqual([...lineKeys].sort());
    const detail = await read(documentId);
    const secrets = [...Object.values(invoiceMarkers), ...generated(detail)];
    expect(generated(detail)).toEqual(
      expect.arrayContaining([documentId, detail.document.postedAt]),
    );
    for (const payload of [JSON.stringify(sent), JSON.stringify(adapter.calls)])
      for (const secret of secrets) expect(payload).not.toContain(secret);
  }
}, 60_000);

it("answers 404 for an unknown, another company's or an opening item and 400 for a bad request (AC5)", async () => {
  const { target, adapter, post } = await start();
  const id = await post(markerInvoice("2026-01-30"));
  const opening = "6f1c2a4e-8b3d-4c5e-9f70-1a2b3c4d5e6f";
  copyAsOpeningItem(target.filename, id, opening);
  for (const body of [
    invoiceBody("0d9c8b7a-6e5f-4a3b-8c2d-1e0f9a8b7c6d"),
    invoiceBody(id, {}, { company: "DEFAULT" }),
    invoiceBody(opening),
  ])
    expect((await target.send("interpret", body)).status).toBe(404);
  for (const body of [
    invoiceBody(id.toUpperCase()),
    invoiceBody(`${id.slice(0, 14)}1${id.slice(15)}`),
    invoiceBody(`${id}0`),
    invoiceBody(id, { party: invoiceMarkers.party }),
  ])
    expect((await target.send("interpret", body)).status).toBe(400);
  expect(adapter.calls).toHaveLength(0);
}, 60_000);
