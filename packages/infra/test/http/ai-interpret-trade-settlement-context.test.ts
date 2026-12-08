import type { TradeSettlementPreview } from "@erp/core/application";
import { formatMinor, type TradeSettlementCommand } from "@erp/core/domain";
import { expect, it, vi } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  invoiceMarkers,
  markerInvoice,
  markerLine,
} from "../support/ai-interpret-invoice-markers.ts";
import {
  type Pick,
  sentSettlementContext,
  settlementBody,
  settlementInterpretHarness,
} from "../support/ai-interpret-settlement-http.ts";

// AI-23 (D1072) AC 2 on company AI (CNY, scale 2). Every amount is the preview's of the same
// command, plus hand-checked constants: the marker invoice is 400.00 net + 52.00 tax = 452.00,
// 1.5 % of the net (6.00) off within seven days; USD booked at 7.10 or 7.30 and settled at 7.20
// realizes 0.10 CNY per USD, a gain on a receipt booked at 7.10 and a loss on a payment.
const start = settlementInterpretHarness();
const money = (minor: number) => formatMinor(minor, 2);
const markerLines = [markerLine(1, "3"), markerLine(2, "2", "50.00")];

type Started = Awaited<ReturnType<typeof start>>;
/** Interprets `command` once and returns the context sent with the preview it was read from. */
async function interpreted(started: Started, command: TradeSettlementCommand) {
  const preview = await started.preview(command);
  const reads = vi.spyOn(started.target.tradeDocs, "previewSettlementOn");
  await askInterpret(started.target, settlementBody(command, preview.fingerprint));
  expect(reads).toHaveBeenCalledTimes(1);
  reads.mockRestore();
  return { preview, context: sentSettlementContext(started.adapter) };
}

/** The context's allocations as the preview shows them, in the command's order. */
const shownAllocations = (command: TradeSettlementCommand, preview: TradeSettlementPreview) =>
  command.items.slice(0, 10).map((item) => {
    const allocation = preview.allocations.find(({ itemId }) => itemId === item.itemId);
    if (!allocation) throw new Error(`No allocation for ${item.itemId}`);
    const { gross, net, tax, discount, cash, settledGross, remainingGross } = allocation;
    return {
      ...{ gross: money(gross), net: money(net), tax: money(tax), discount: money(discount) },
      ...{ cash: money(cash), discountAvailable: allocation.discountAvailable },
      ...{ takeDiscount: item.takeDiscount, settledGross: money(settledGross) },
      remainingGross: money(remainingGross),
    };
  });

/** The top-level keys every context carries, as the preview shows them. */
const shownTotals = (command: TradeSettlementCommand, preview: TradeSettlementPreview) => ({
  scope: "tradeSettlement",
  teaching: false,
  language: "zh",
  side: command.side,
  currency: command.currency,
  accountingDate: command.accountingDate,
  itemCount: command.items.length,
  gross: money(preview.gross),
  cash: money(preview.cash),
  discount: money(preview.discount),
  allocations: shownAllocations(command, preview),
});

/** Expects no party, payment or item id, document number, fingerprint or account in `context`. */
function expectPrivate(
  context: unknown,
  command: TradeSettlementCommand,
  preview: TradeSettlementPreview,
  documentNumbers: readonly string[] = [],
) {
  const serialized = JSON.stringify(context);
  const ids = [command.party, command.paymentId, ...command.items.map((item) => item.itemId)];
  for (const marker of [...ids, ...documentNumbers, preview.fingerprint])
    expect(serialized).not.toContain(marker);
  const accounts = preview.journal.journals.flatMap((journal) =>
    journal.lines.map((l) => l.account),
  );
  expect(accounts.length).toBeGreaterThan(0);
  for (const account of new Set(accounts)) expect(serialized).not.toContain(`"${account}"`);
}

it("sends a CNY receipt in full with the discount as its preview shows it (AC2)", async () => {
  const started = await start();
  const changes = { externalInvoice: invoiceMarkers.externalInvoice };
  const id = await started.post(markerInvoice("2026-03-02", markerLines, changes));
  const command = await started.markerCommand("2026-03-05", [[id, 45200, true]]);
  const { preview, context } = await interpreted(started, command);
  expect(context).toEqual(shownTotals(command, preview));
  expect(context).toMatchObject({ gross: "452.00", cash: "446.00", discount: "6.00" });
  expect(context.allocations).toMatchObject([
    { discountAvailable: true, takeDiscount: true, remainingGross: "0.00" },
  ]);
  expectPrivate(context, command, preview, [invoiceMarkers.externalInvoice]);
}, 60_000);

it("sends a part settlement with the balance left on the item (AC2)", async () => {
  const started = await start();
  const id = await started.post(markerInvoice("2026-03-02"));
  const command = await started.markerCommand("2026-03-05", [[id, 20000]]);
  const { preview, context } = await interpreted(started, command);
  expect(context).toEqual(shownTotals(command, preview));
  expect(context.allocations).toMatchObject([
    { gross: "200.00", cash: "200.00", discount: "0.00", remainingGross: "252.00" },
  ]);
  expectPrivate(context, command, preview);
}, 60_000);

it.each([
  ["AP", "V1", "loss"],
  ["AR", "C1", "gain"],
] as const)(
  "sends a USD %s settlement's realized %s (AC2)",
  async (side, party, effect) => {
    const started = await start();
    await started.enableUsd();
    const id = await started.usdInvoice(side, "2026-02-10", "100.00");
    const command = await started.command(side, party, "USD", "2026-03-05", [[id, 10000]]);
    const { preview, context } = await interpreted(started, command);
    const [item] = preview.fx?.items ?? [];
    expect(item).toMatchObject({ realizedEffect: effect });
    expect(item.realizedAccMinor).toBeGreaterThan(0);
    expect(context).toEqual({
      ...shownTotals(command, preview),
      fx: {
        rate: "7.20000000",
        accountingCurrency: "CNY",
        realized: "10.00",
        realizedEffect: effect,
      },
    });
    expectPrivate(context, command, preview);
  },
  60_000,
);

it("sends 10 of 11 USD items and nets the realized difference over all 11 (AC2)", async () => {
  const started = await start();
  await started.enableUsd();
  const picks: Pick[] = [];
  for (let n = 0; n < 10; n += 1)
    picks.push([await started.usdInvoice("AR", "2026-02-10", "100.00"), 10000]);
  // Booked at 7.30 and received at 7.20: a 10.00 loss that only the 11th item carries.
  picks.push([await started.usdInvoice("AR", "2026-02-20", "100.00"), 10000]);
  const command = await started.command("AR", "C1", "USD", "2026-03-05", picks);
  const { preview, context } = await interpreted(started, command);
  expect(preview.fx?.items.at(-1)).toMatchObject({ realizedEffect: "loss" });
  expect(context.allocations).toHaveLength(10);
  expect(context).toEqual({
    ...shownTotals(command, preview),
    itemCount: 11,
    fx: {
      rate: "7.20000000",
      accountingCurrency: "CNY",
      realized: "90.00",
      realizedEffect: "gain",
    },
  });
  expect(context).toMatchObject({ gross: "1100.00", cash: "1100.00" });
  expectPrivate(context, command, preview);
}, 120_000);
