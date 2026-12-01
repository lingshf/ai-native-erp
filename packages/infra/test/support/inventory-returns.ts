// INV-11: return credits and their cancellation on the inventory ledger, with the rows, journal
// lines and reconciliation the return tests assert. Ids and dates are always passed in.
import { expect } from "vitest";
import type {
  TradeActionCommand,
  TradeActionPreview,
  TradeInvoiceLineInput,
} from "@erp/core/domain";
import {
  fixedId,
  INVENTORY_ACCOUNT,
  type InventoryTestLedger,
  inventorySteps,
  invoiceOnDay,
} from "./inventory-ledger.ts";
import { withReadonly } from "./trade-ledger.ts";

/** The inventory control accounts the return tests use (D655 rebinding to 1320). */
export const INVENTORY_ACCOUNTS = [INVENTORY_ACCOUNT, "1320"];
export interface CreditLineInput {
  readonly sourceLineId: string;
  readonly quantity: string;
  readonly movement?: "return";
}
/** A physical return of `quantity` from invoice line `sourceLineId`. */
export const returned = (sourceLineId: string, quantity: string): CreditLineInput => ({
  sourceLineId,
  quantity,
  movement: "return",
});
/** Each journal line of a preview as account / debit / credit. */
export const journalOf = (preview: TradeActionPreview) =>
  preview.journal.journals[0].lines.map(({ account, debit, credit }) => ({
    account,
    debit,
    credit,
  }));

export function returnSteps(env: InventoryTestLedger) {
  const { ledger } = env;
  const steps = inventorySteps(env);
  const purchase = (n: number, day: string, lines: TradeInvoiceLineInput[]) =>
    steps.postFixed(invoiceOnDay(n, day, lines));
  const sale = (n: number, day: string, lines: TradeInvoiceLineInput[]) =>
    steps.postFixed(invoiceOnDay(n, day, lines, { side: "AR", party: "C1" }));

  /** Credit `actionNo` on invoice `n`, dated `day` throughout. */
  async function creditCommand(n: number, actionNo: number, day: string, lines: CreditLineInput[]) {
    const invoiceId = fixedId(n);
    return {
      company: "DEFAULT",
      actionId: fixedId(actionNo),
      accountingDate: day,
      documentDate: day,
      taxDate: day,
      kind: "credit" as const,
      invoiceId,
      revision: (await steps.current(invoiceId)).revision,
      lines,
    };
  }
  /** Confirms `command` on `fingerprint`; the idempotency key is fixed by the action number. */
  const confirmWith = (command: TradeActionCommand, fingerprint: string) =>
    ledger.service.confirmAction({
      command,
      fingerprint,
      idempotencyKey: fixedId(Number(command.actionId.slice(-12)) + 5000),
      confirmation: "POST",
    });
  async function confirmed(command: TradeActionCommand) {
    const preview = await ledger.service.previewAction(command);
    return { preview, receipt: await confirmWith(command, preview.fingerprint) };
  }
  const creditOn = async (n: number, actionNo: number, day: string, lines: CreditLineInput[]) =>
    confirmed(await creditCommand(n, actionNo, day, lines));
  /** Cancels credit `creditNo` of invoice `n` with action `actionNo` on `day`. */
  async function cancelCreditCommand(creditNo: number, n: number, actionNo: number, day: string) {
    const command = await steps.cancelCommand(fixedId(creditNo), actionNo, day);
    return { ...command, relatedRevision: (await steps.current(fixedId(n))).revision };
  }
  const cancelCreditOn = async (creditNo: number, n: number, actionNo: number, day: string) =>
    confirmed(await cancelCreditCommand(creditNo, n, actionNo, day));

  /** Return-specific movement columns, in posting order. */
  const returnMovements = () =>
    withReadonly(ledger.filename, (raw) =>
      raw
        .prepare(
          "SELECT sequence,kind,accounting_date,line_id,quantity_micros,cost_minor,credit_id,source_sequence,reverses_sequence FROM inventory_movements WHERE kind NOT IN ('receipt','issue') ORDER BY sequence",
        )
        .all(),
    );
  /** Every layer's account and remaining quantity / cost, by sequence. */
  const layerRemaining = () =>
    withReadonly(ledger.filename, (raw) =>
      raw
        .prepare(
          "SELECT sequence,inventory_account,remaining_quantity_micros,remaining_cost_minor FROM inventory_layers ORDER BY sequence",
        )
        .all(),
    );
  /**
   * §15.9: on every cutoff, each inventory account's trade difference is 0, and on the last the
   * subledger equals the open layers' remaining cost (conservation over all movement kinds).
   */
  async function expectReconciled(cutoffs: readonly string[]) {
    for (const cutoff of cutoffs) {
      const rows = await env.store.read((repo) => repo.tradeReconciliation("DEFAULT", cutoff));
      for (const row of rows.filter((item) => INVENTORY_ACCOUNTS.includes(item.account)))
        expect(row, `${row.account} on ${cutoff}`).toMatchObject({ tradeDifferenceMinor: 0 });
    }
    const current = await env.store.read((repo) =>
      repo.tradeReconciliation("DEFAULT", "9999-12-31"),
    );
    const remaining: Record<string, number> = {};
    for (const layer of (await layerRemaining()) as LayerRow[])
      remaining[layer.inventory_account] =
        (remaining[layer.inventory_account] ?? 0) + layer.remaining_cost_minor;
    for (const [account, cost] of Object.entries(remaining))
      expect(current.find((row) => row.account === account)?.subledgerMinor, account).toBe(cost);
  }
  return {
    ...steps,
    purchase,
    sale,
    creditCommand,
    confirmWith,
    creditOn,
    cancelCreditCommand,
    cancelCreditOn,
    returnMovements,
    layerRemaining,
    expectReconciled,
  };
}

interface LayerRow {
  readonly inventory_account: string;
  readonly remaining_cost_minor: number;
}
