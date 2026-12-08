import { randomUUID } from "node:crypto";
import type { TradeActionPreview } from "@erp/core/application";
import { formatMinor, type TradeActionCommand } from "@erp/core/domain";
import { expect, it, vi } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { invoiceMarkers } from "../support/ai-interpret-invoice-markers.ts";
import {
  type ActionStarted,
  actionBody,
  actionInterpretHarness,
  cancelReason,
  cnyActions,
  sentActionContext,
} from "../support/ai-interpret-action-http.ts";

// AI-24 (D1079) AC 2 on company AI (CNY, scale 2). Every amount is the preview's of the same
// command, row by row, plus hand-checked constants: a marker invoice is 400.00 net + 52.00 tax =
// 452.00 (lines of 3 × 100.00 and 2 × 50.00); USD is booked at 7.10 until 2026-02-14, 7.30 from
// 2026-02-15 and 7.20 from 2026-03-01.
const start = actionInterpretHarness();
const money = (minor: number) => formatMinor(minor, 2);

/** Interprets `command` once and returns the context sent with the preview it was read from. */
async function interpreted(started: ActionStarted, command: TradeActionCommand) {
  const preview = await started.previewAction(command);
  const reads = vi.spyOn(started.target.tradeDocs, "previewActionOn");
  await askInterpret(started.target, actionBody(command, preview.fingerprint));
  expect(reads).toHaveBeenCalledTimes(1);
  reads.mockRestore();
  return { preview, context: sentActionContext(started.adapter) };
}

/** The keys every context carries, row by row as the preview shows them. */
const shown = (command: TradeActionCommand, preview: TradeActionPreview, side = "AR") => ({
  scope: "tradeAction",
  teaching: false,
  language: "zh",
  kind: command.kind,
  side,
  currency: preview.changes[0]?.after.currency,
  accountingDate: command.accountingDate,
  gross: money(preview.gross),
  changeCount: preview.changes.length,
  changes: preview.changes.slice(0, 10).map(({ before, after }) => ({
    itemKind: after.kind,
    beforeRemaining: before ? money(before.remainingGross) : null,
    afterRemaining: money(after.remainingGross),
    status: after.status,
  })),
});

/** A credit's lines as the preview shows them, without source line ids. */
const shownLines = (preview: TradeActionPreview) => ({
  creditLines: preview.creditLines.map(({ quantity, net, tax, deductibleTax }) => ({
    quantity,
    net: money(net),
    tax: money(tax),
    deductibleTax: money(deductibleTax),
  })),
  creditLineCount: preview.creditLines.length,
});

/** Expects no reason, party, id, document number, fingerprint or account in `context`. */
function expectPrivate(context: unknown, command: TradeActionCommand, preview: TradeActionPreview) {
  const serialized = JSON.stringify(context);
  const ids = preview.changes.flatMap(({ after }) => [after.itemId, after.party, after.externalNo]);
  const markers = [cancelReason, command.actionId, preview.fingerprint, invoiceMarkers.party];
  for (const marker of [...ids.filter(Boolean), ...markers])
    expect(serialized).not.toContain(marker);
  const accounts = preview.journal.journals.flatMap((journal) =>
    journal.lines.map((l) => l.account),
  );
  expect(accounts.length).toBeGreaterThan(0);
  for (const account of new Set(accounts)) expect(serialized).not.toContain(`"${account}"`);
}

it("sends each CNY kind with exactly its own keys, row by row (AC2)", async () => {
  const started = await start();
  const { invoices: _, ...commands } = await cnyActions(started);
  const constants = {
    advance: { gross: "200.00", changes: [{ beforeRemaining: null, afterRemaining: "200.00" }] },
    credit: {
      gross: "113.00",
      changes: [
        { itemKind: "invoice", beforeRemaining: "452.00", afterRemaining: "452.00" },
        { itemKind: "credit", beforeRemaining: null, afterRemaining: "113.00" },
      ],
    },
    apply: {
      gross: "300.00",
      changes: [
        { itemKind: "advance", beforeRemaining: "300.00", afterRemaining: "0.00" },
        { itemKind: "invoice", beforeRemaining: "452.00", afterRemaining: "152.00" },
      ],
    },
    cancel: { changes: [{ beforeRemaining: "452.00", status: "cancelled" }] },
    reverse: { changes: [{ beforeRemaining: "0.00", afterRemaining: "452.00", status: "open" }] },
  };
  for (const [kind, command] of Object.entries(commands)) {
    const { preview, context } = await interpreted(started, command);
    const lines = command.kind === "credit" ? shownLines(preview) : {};
    expect(context).toEqual({ ...shown(command, preview), ...lines });
    expect(context).toMatchObject(constants[kind as keyof typeof constants]);
    expectPrivate(context, command, preview);
  }
  expect(started.adapter.calls[1]?.context).toMatchObject({
    kind: "credit",
    creditLines: [{ quantity: "1", net: "100.00", tax: "13.00" }],
    creditLineCount: 1,
  });
}, 120_000);

it("sends a USD advance's conversion at its date's rate and a credit's at the invoice's (AC2)", async () => {
  const started = await start();
  await started.enableUsd();
  const advance = started.advance("2026-03-05", "AP", "V1", "USD", 10_000);
  const sent = await interpreted(started, advance);
  expect(sent.context).toEqual({
    ...shown(advance, sent.preview, "AP"),
    fx: { rate: "7.20000000", accountingCurrency: "CNY", accountingGross: "720.00" },
  });
  const invoice = await started.usdInvoice("AR", "2026-02-10", "113.00");
  const credit = await started.credit("2026-03-05", invoice, [["L1", "1"]]);
  const { preview, context } = await interpreted(started, credit);
  const fx = preview.fx && "netAccMinor" in preview.fx ? preview.fx : undefined;
  expect(fx?.rate.rate).toBe("7.10000000");
  expect(context).toEqual({
    ...shown(credit, preview),
    ...shownLines(preview),
    fx: {
      rate: "7.10000000",
      accountingCurrency: "CNY",
      accountingGross: money(fx?.grossAccMinor ?? Number.NaN),
    },
  });
  expect(context).toMatchObject({ gross: "113.00", fx: { accountingGross: "802.30" } });
  expectPrivate(context, credit, preview);
}, 60_000);

/** Confirms one USD settlement of 100.00 on each of `ids` on 2026-03-05; returns its payment id. */
async function payInUsd(started: ActionStarted, side: "AR" | "AP", ids: readonly string[]) {
  const picks = ids.map((id) => [id, 10_000] as const);
  const party = side === "AR" ? "C1" : "V1";
  const settlement = await started.command(side, party, "USD", "2026-03-05", picks);
  const paid = await started.target.tradeDocs.previewSettlement(settlement);
  const rate = paid.fx && {
    rate: { validFrom: paid.fx.rate.validFrom, version: paid.fx.rate.version },
  };
  await started.target.tradeDocs.confirmSettlement({
    command: settlement,
    fingerprint: paid.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
    ...rate,
  });
  return settlement.paymentId;
}

const shares = (preview: TradeActionPreview) =>
  preview.fx && "items" in preview.fx ? preview.fx.items : [];

// D1080: netting books a positive difference as a gain on both sides (fx-settlement.ts
// nettingShares), so an apply's loss is a negative share; the positive share booked as a loss is
// the reversal of an AP payment's gain, covered by the next test.
it("sends a USD apply's realized loss from its negative share (AC2, D1080)", async () => {
  const started = await start();
  await started.enableUsd();
  // Received from C1 at 7.10 and applied to an invoice booked at 7.30: 0.20 CNY per USD lost.
  const advance = started.advance("2026-02-10", "AR", "C1", "USD", 10_000);
  await started.confirmAction(advance);
  const invoice = await started.usdInvoice("AR", "2026-02-20", "100.00");
  const apply = await started.apply("2026-03-05", advance.actionId, invoice, 10_000);
  const { preview, context } = await interpreted(started, apply);
  expect(shares(preview)).toMatchObject([
    { realizedAccMinor: 0, realizedEffect: "none" },
    { realizedAccMinor: -2000, realizedEffect: "loss" },
  ]);
  expect(context).toEqual({
    ...shown(apply, preview),
    fx: { accountingCurrency: "CNY", realized: "20.00", realizedEffect: "loss" },
  });
  expectPrivate(context, apply, preview);
}, 60_000);

it("sends the loss of an AP reversal whose share is positive (AC2, D1080)", async () => {
  const started = await start();
  await started.enableUsd();
  // Booked at 7.30 and paid at 7.20 gains 10.00; reversing it books +10.00 as a loss.
  const invoice = await started.usdInvoice("AP", "2026-02-20", "100.00");
  const paymentId = await payInUsd(started, "AP", [invoice]);
  const reverse = await started.reverse("2026-03-06", paymentId, [invoice]);
  const { preview, context } = await interpreted(started, reverse);
  expect(shares(preview)).toMatchObject([{ realizedAccMinor: 1000, realizedEffect: "loss" }]);
  expect(context).toEqual({
    ...shown(reverse, preview, "AP"),
    fx: { accountingCurrency: "CNY", realized: "10.00", realizedEffect: "loss" },
  });
  expectPrivate(context, reverse, preview);
}, 60_000);

it("sends 10 of a reversal's 11 changes and nets the realized difference over all 11 (AC2)", async () => {
  const started = await start();
  await started.enableUsd();
  const ids: string[] = [];
  for (let n = 0; n < 10; n += 1) ids.push(await started.usdInvoice("AR", "2026-02-10", "100.00"));
  // Booked at 7.30 and received at 7.20: reversing that loss gains 10.00 on the 11th item only.
  ids.push(await started.usdInvoice("AR", "2026-02-20", "100.00"));
  const reverse = await started.reverse("2026-03-06", await payInUsd(started, "AR", ids), ids);
  const { preview, context } = await interpreted(started, reverse);
  const gains = shares(preview).filter((item) => item.realizedEffect === "gain");
  expect(gains.map((item) => item.itemId)).toEqual([preview.changes[10]?.after.itemId]);
  expect(context.changes).toHaveLength(10);
  // 10 × −10.00 + 10.00: without the unlisted 11th item it would be 100.00.
  expect(context).toEqual({
    ...shown(reverse, preview),
    changeCount: 11,
    fx: { accountingCurrency: "CNY", realized: "90.00", realizedEffect: "loss" },
  });
  expectPrivate(context, reverse, preview);
}, 120_000);
