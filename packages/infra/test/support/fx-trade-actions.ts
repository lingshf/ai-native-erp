// FX-05: typed actions and payments on the EUR-accounting ledger of fx-trade-fixture.ts, each dated
// one business day throughout.
import { randomUUID } from "node:crypto";
import type { TradeSettlementCommand, TradeSide } from "@erp/core/domain";
import type { InventoryTestLedger } from "./inventory-ledger.ts";
import { company } from "./fx-trade-fixture.ts";
import { tradeSteps } from "./trade-ledger.ts";

const dated = (day: string) => ({ accountingDate: day, documentDate: day, taxDate: day });
export type CreditLine = { sourceLineId: string; quantity: string; movement?: "return" };

/** Credits, payments, advances, applications and reversals on the test's ledger. */
export function fxActions({ ledger }: InventoryTestLedger) {
  const { act, actionHeader, current } = tradeSteps(ledger);
  const header = (day: string) => ({ ...actionHeader(), ...dated(day) });
  const revision = async (itemId: string) => (await current(itemId)).revision;

  /** The credit command for `lines` of `invoiceId` on `day`, at the invoice's current revision. */
  const creditCommand = async (invoiceId: string, day: string, lines: CreditLine[]) => ({
    ...header(day),
    kind: "credit" as const,
    invoiceId,
    revision: await revision(invoiceId),
    lines,
  });
  const credit = async (invoiceId: string, day: string, lines: CreditLine[]) =>
    act(await creditCommand(invoiceId, day, lines));
  const apply = async (sourceId: string, targetId: string, gross: number, day: string) =>
    act({
      ...header(day),
      kind: "apply",
      sourceId,
      sourceRevision: await revision(sourceId),
      targetId,
      targetRevision: await revision(targetId),
      gross,
    });
  const cancel = async (itemId: string, day: string) =>
    act({
      ...header(day),
      kind: "cancel",
      itemId,
      revision: await revision(itemId),
      relatedRevision: null,
      reason: "Fictional cancellation",
    });
  const reverse = async (settlementId: string, itemIds: string[], day: string) =>
    act({
      ...header(day),
      kind: "reverse",
      settlementId,
      items: await Promise.all(
        itemIds.map(async (itemId) => ({ itemId, revision: await revision(itemId) })),
      ),
      reason: "Fictional reversal",
    });
  const advance = (side: TradeSide, party: string, currency: string, gross: number, day: string) =>
    act({ ...header(day), kind: "advance", side, party, currency, gross, dimensions: {} });

  /** Pays `gross` of AR item `itemId` from C1 in `currency` on `day`. */
  async function pay(itemId: string, currency: string, gross: number, day: string) {
    const command: TradeSettlementCommand = {
      company,
      paymentId: randomUUID(),
      side: "AR",
      party: "C1",
      currency,
      ...dated(day),
      items: [{ itemId, revision: await revision(itemId), gross, takeDiscount: false }],
    };
    const { fingerprint } = await ledger.service.previewSettlement(command);
    await ledger.service.confirmSettlement({
      command,
      fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
    });
    return command.paymentId;
  }
  return { creditCommand, credit, apply, cancel, reverse, advance, pay };
}
