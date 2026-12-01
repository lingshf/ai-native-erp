// FX-06 acceptance 11: a fixed run of accounting-currency invoices, actions and settlements with
// fixed ids and clock. The same file ran on the merge base to write `fixtures/fx-06-base.json`, so it
// uses only APIs the base has.
import type { UUID } from "node:crypto";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import type { TradeActionCommand, TradeSettlementCommand } from "@erp/core/domain";
import { expect } from "vitest";
import { journalTools } from "../../src/storage/journals.ts";
import { company, fxInvoice, fxLine, fxSteps } from "./fx-trade-fixture.ts";
import { fixedId, type InventoryTestLedger } from "./inventory-ledger.ts";

/** One confirmation of the run: the envelope sent and the receipt answered. */
export interface FixedConfirm {
  readonly envelope: {
    readonly command: TradeActionCommand | TradeSettlementCommand;
    readonly fingerprint: string;
    readonly idempotencyKey: string;
    readonly confirmation: "POST";
  };
  readonly receipt: unknown;
}

const dated = (day: string) => ({ accountingDate: day, documentDate: day, taxDate: day });

/** Confirms `envelope` as a settlement when it pays, otherwise as an action. */
export const confirmFixed = (env: InventoryTestLedger, envelope: FixedConfirm["envelope"]) =>
  "paymentId" in envelope.command
    ? env.ledger.service.confirmSettlement(envelope as never)
    : env.ledger.service.confirmAction(envelope as never);

/** The fixed confirmations of the run, by name, each replayed once within the run. */
export async function runFixedCommands(env: InventoryTestLedger) {
  useFixedTools(env);
  const { post, current } = fxSteps(env);
  const revisionOf = async (itemId: string) => (await current(itemId)).revision;
  async function sale(n: number) {
    const command = fxInvoice(
      "2026-07-03",
      [fxLine("L1", "CONSULT", "100.00", "V20", { quantity: "2" })],
      { side: "AR", party: "C1", currency: "EUR", documentId: fixedId(100 + n) },
    );
    return (await post({ ...command, externalInvoice: `COMPAT-${n}` }, fixedId(600 + n) as UUID))
      .receipt.documentId;
  }
  const act = (n: number, day: string, body: object) =>
    confirmed(env, {
      command: { company, actionId: fixedId(200 + n), ...dated(day), ...body } as never,
      idempotencyKey: fixedId(400 + n),
    });
  const settle = async (n: number, itemId: string, gross: number, takeDiscount: boolean) =>
    confirmed(env, {
      command: {
        company,
        paymentId: fixedId(300 + n),
        side: "AR",
        party: "C1",
        currency: "EUR",
        ...dated("2026-07-06"),
        items: [{ itemId, revision: await revisionOf(itemId), gross, takeDiscount }],
      },
      idempotencyKey: fixedId(500 + n),
    });
  const items: string[] = [];
  for (let n = 1; n <= 5; n++) items.push(await sale(n));
  return runActions(items, { act, settle, revisionOf });
}

type Steps = {
  act: (n: number, day: string, body: object) => Promise<FixedConfirm>;
  settle: (
    n: number,
    itemId: string,
    gross: number,
    takeDiscount: boolean,
  ) => Promise<FixedConfirm>;
  revisionOf: (itemId: string) => Promise<number>;
};
/** Credit, apply, cancel, pay, discount, reverse and two advances, in this order. */
async function runActions(items: string[], { act, settle, revisionOf }: Steps) {
  const [invoice, target, cancelled, paid, discounted] = items as [
    string,
    string,
    string,
    string,
    string,
  ];
  const results: Record<string, FixedConfirm> = {};
  results.credit = await act(1, "2026-07-04", {
    kind: "credit",
    invoiceId: invoice,
    revision: await revisionOf(invoice),
    lines: [{ sourceLineId: "L1", quantity: "1" }],
  });
  results.apply = await act(2, "2026-07-05", {
    kind: "apply",
    sourceId: fixedId(201),
    sourceRevision: await revisionOf(fixedId(201)),
    targetId: target,
    targetRevision: await revisionOf(target),
    gross: 6000,
  });
  results.cancel = await act(3, "2026-07-05", {
    kind: "cancel",
    itemId: cancelled,
    revision: await revisionOf(cancelled),
    relatedRevision: null,
    reason: "Fictional cancellation",
  });
  results.pay = await settle(1, paid, 6000, false);
  results.discount = await settle(2, discounted, 24000, true);
  results.reverse = await act(4, "2026-07-07", {
    kind: "reverse",
    settlementId: fixedId(301),
    items: [{ itemId: paid, revision: await revisionOf(paid) }],
    reason: "Fictional reversal",
  });
  for (const [n, side, party] of [
    [5, "AR", "C1"],
    [6, "AP", "V1"],
  ] as const)
    results[`advance${side === "AR" ? "Ar" : "Ap"}`] = await act(n, "2026-07-07", {
      kind: "advance",
      side,
      party,
      currency: "EUR",
      gross: 100,
      dimensions: {},
    });
  return results;
}

/** Journal ids counted from 900 and a fixed clock, so every receipt is the same on each run. */
function useFixedTools(env: InventoryTestLedger) {
  let next = 900;
  const tools = {
    ...journalTools,
    id: () => fixedId(next++),
    now: () => "2026-07-31T00:00:00.000Z",
  };
  env.ledger.service = new TradeDocumentService(
    env.store,
    new JournalService(env.store, tools),
    tools,
  );
}

/** Previews `command`, confirms it with the preview's fingerprint and replays the envelope once. */
async function confirmed(
  env: InventoryTestLedger,
  { command, idempotencyKey }: Pick<FixedConfirm["envelope"], "command" | "idempotencyKey">,
): Promise<FixedConfirm> {
  const { service } = env.ledger;
  const preview =
    "paymentId" in command
      ? await service.previewSettlement(command)
      : await service.previewAction(command);
  const envelope = {
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey,
    confirmation: "POST" as const,
  };
  const receipt = await confirmFixed(env, envelope);
  expect(await confirmFixed(env, envelope)).toEqual(receipt);
  return { envelope, receipt };
}
