// FX-10b (fx design §12, D794): F3, a partial USD receipt against one confirmed 100-line USD sale
// through production HTTP. Every sample checks H (historical share), P (paid at the receipt day's
// spot rate) and realized = P − H; each confirmed receipt is reversed untimed, and the invoice is
// cancelled after F3 so its zero balance leaves F4's revaluation objects as seeded.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { tradeSettlementPreviewSchema, tradeSettlementReceiptSchema } from "@erp/core/contracts";
import { divideRounded, parseRate } from "@erp/core/domain";
import { COMPANY, fixtureRate, usdAccounting } from "./fx-fixture.ts";
import type { LedgerProbe } from "./fx-probe.ts";
import { actionHeader, cancelSale, confirmSale, postTradeAction, previewSale } from "./fx-sale.ts";
import { type Server, measure } from "./tax.ts";
import { partyCode } from "./trade-fixture.ts";

const PREVIEW_PATH = "/api/v1/trade/settlements/preview";
const CONFIRM_PATH = "/api/v1/trade/settlements";
/** A spot day after the invoice day, so the receipt rate differs and realized ≠ 0. */
const RECEIPT_DAY = "2026-07-15";

type Invoice = { itemId: string; entryId: string; grossMinor: number; heldMinor: number };

/** F3's untimed setup: one confirmed USD sale, its USD gross G and its H₀. */
async function confirmInvoice(server: Server, probe: LedgerProbe): Promise<Invoice> {
  const confirmed = await confirmSale(server, probe, await previewSale(server));
  const { documentId: itemId, entryId } = confirmed;
  const grossMinor = confirmed.value.gross;
  return { itemId, entryId, grossMinor, heldMinor: probe.heldGross(itemId) };
}

/** H, P and realized of applying `amount` of the invoice at the receipt day's spot rate. */
function expectedShares(invoice: Invoice, amount: number) {
  const rate = parseRate(fixtureRate("USD", RECEIPT_DAY).rate);
  assert.ok(rate.ok);
  const hist = divideRounded(
    BigInt(invoice.heldMinor) * BigInt(amount),
    BigInt(invoice.grossMinor),
  );
  const paid = usdAccounting(amount, Number(rate.rateE8));
  return { histAccMinor: Number(hist), paidAccMinor: paid, realizedAccMinor: paid - Number(hist) };
}

type Shares = ReturnType<typeof expectedShares>;
type FxShare = { items: readonly ({ itemId: string } & Shares)[] } | undefined;

function assertShares(fx: FxShare, invoice: Invoice, expected: Shares) {
  const [item] = fx?.items ?? [];
  assert.ok(item && fx?.items.length === 1, "one FX item share");
  const { itemId, histAccMinor, paidAccMinor, realizedAccMinor } = item;
  assert.deepEqual(
    { itemId, histAccMinor, paidAccMinor, realizedAccMinor },
    { itemId: invoice.itemId, ...expected },
  );
  assert.notEqual(realizedAccMinor, 0, "receipt rate differs from the invoice rate");
}

/** Previews receiving a third of the invoice at its current revision and checks H, P, realized. */
async function previewReceipt(server: Server, probe: LedgerProbe, invoice: Invoice) {
  const amount = Math.floor(invoice.grossMinor / 3);
  const revision = probe.itemRevision(invoice.itemId);
  const command = {
    company: COMPANY,
    paymentId: randomUUID(),
    side: "AR",
    party: partyCode(1),
    currency: "USD",
    accountingDate: RECEIPT_DAY,
    documentDate: RECEIPT_DAY,
    taxDate: RECEIPT_DAY,
    items: [{ itemId: invoice.itemId, revision, gross: amount, takeDiscount: false }],
  };
  const expected = expectedShares(invoice, amount);
  const preview = await server.http(PREVIEW_PATH, tradeSettlementPreviewSchema, command);
  assert.equal(preview.value.gross, amount);
  assert.deepEqual(
    preview.value.fx && {
      validFrom: preview.value.fx.rate.validFrom,
      version: preview.value.fx.rate.version,
    },
    { validFrom: RECEIPT_DAY, version: 1 },
  );
  assertShares(preview.value.fx, invoice, expected);
  return { command, preview, expected };
}
type Previewed = Awaited<ReturnType<typeof previewReceipt>>;

async function confirmReceipt(server: Server, invoice: Invoice, previewed: Previewed) {
  const { command, preview, expected } = previewed;
  const rate = preview.value.fx?.rate;
  const confirmed = await server.http(CONFIRM_PATH, tradeSettlementReceiptSchema, {
    command,
    fingerprint: preview.value.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
    rate: rate && { validFrom: rate.validFrom, version: rate.version },
  });
  assert.equal(confirmed.value.paymentId, command.paymentId);
  assertShares(confirmed.value.fx, invoice, expected);
  return confirmed;
}

/** Untimed reset: reverses the receipt so the invoice is open in full again. */
async function reverseReceipt(
  server: Server,
  probe: LedgerProbe,
  invoice: Invoice,
  paymentId: string,
) {
  const revision = probe.itemRevision(invoice.itemId);
  await postTradeAction(server, {
    ...actionHeader(RECEIPT_DAY),
    kind: "reverse",
    settlementId: paymentId,
    reason: "FX-10b bench reset",
    items: [{ itemId: invoice.itemId, revision }],
  });
}

/** F3: preview and confirm of the partial USD receipt, ≤ `budgetMs` each. */
export async function measureSettlement(server: Server, probe: LedgerProbe, budgetMs: number) {
  const invoice = await confirmInvoice(server, probe);
  const confirm = async () => {
    const confirmed = await confirmReceipt(
      server,
      invoice,
      await previewReceipt(server, probe, invoice),
    );
    await reverseReceipt(server, probe, invoice, confirmed.value.paymentId);
    return confirmed;
  };
  const scenarios = [
    await measure(
      "F3-usd-partial-receipt-preview",
      PREVIEW_PATH,
      budgetMs,
      async () => (await previewReceipt(server, probe, invoice)).preview,
      "none: preview writes nothing",
    ),
    await measure(
      "F3-usd-partial-receipt-confirm",
      CONFIRM_PATH,
      budgetMs,
      confirm,
      "each confirmed receipt reversed untimed via trade actions (FX-06); the invoice cancelled after F3",
    ),
  ];
  const revision = probe.itemRevision(invoice.itemId);
  const cancelEntry = await cancelSale(server, invoice.itemId, revision, RECEIPT_DAY);
  probe.assertCancelled(invoice.itemId, [invoice.entryId, cancelEntry]);
  return scenarios;
}
