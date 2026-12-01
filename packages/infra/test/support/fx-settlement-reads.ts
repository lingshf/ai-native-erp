// FX-06: the U fixture (a `revaluation` bucket row and its balancing accounting-currency journal,
// posted by a non-trade adapter) and the side-table and GL reads of the settlement tests.
import { randomUUID } from "node:crypto";
import { JournalService } from "@erp/core/application";
import { insertFxUnrealizedEntries } from "../../src/storage/fx-amounts.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { rawConnection, withRaw } from "./fx-amounts-fixture.ts";
import { company, fxSteps } from "./fx-trade-fixture.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";

export interface SettlementRow {
  itemId: string;
  hist: number;
  unrealized: number;
  paid: number;
  discount: number;
  realized: number;
}

/** The U fixture on the test's ledger. */
export function fxUnrealizedFixture(env: InventoryTestLedger) {
  const { ledger } = env;
  const steps = fxSteps(env);
  /**
   * U fixture: `amount` (signed, positive = carrying amount up) in bucket `plAccount` of `itemId`
   * effective `day`, and the balancing journal between its control account and the bucket account.
   * Returns the journal's signed (debit − credit) amount on the control account.
   */
  async function unrealized(itemId: string, plAccount: string, amount: number, day: string) {
    await withRaw(ledger.filename, (raw) =>
      insertFxUnrealizedEntries(rawConnection(raw), company, [
        {
          itemId,
          sourceKind: "revaluation",
          sourceId: randomUUID(),
          plAccount,
          dimensionKey: "{}",
          effectiveDate: day,
          amountAccMinor: amount,
        },
      ]),
    );
    const item = await steps.current(itemId);
    const debitControl = amount > 0 === ((item.kind === "invoice") === (item.side === "AR"));
    const value = (Math.abs(amount) / 100).toFixed(2);
    const leg = (account: string, debit: boolean) => ({
      account,
      debit: debit ? value : "",
      credit: debit ? "" : value,
      dimensions: {},
      suspense: null,
    });
    await postImported(env, day, [
      leg(item.controlAccount, debitControl),
      leg(plAccount, !debitControl),
    ]);
    return {
      controlAccount: item.controlAccount,
      signed: debitControl ? Math.abs(amount) : -Math.abs(amount),
    };
  }
  return { unrealized };
}

/** Posts `lines` on `date` through a non-trade adapter. */
export async function postImported(env: InventoryTestLedger, date: string, lines: object[]) {
  const { ledger } = env;
  const draft = {
    id: randomUUID(),
    revision: 0,
    sourceRef: `FICTIONAL-REVALUATION-${randomUUID()}`,
    date,
    memo: "FX-06 U fixture",
    kind: "normal" as const,
    operation: "journal" as const,
    originalId: null,
    headerDimensions: {},
    lines,
  };
  const saved = await ledger.journals.save(company, draft as never);
  const imported = new JournalService(env.store, journalTools, { IMPORT: ["AP", "AR"] }).adapter(
    "IMPORT",
  );
  const preview = await imported.preview(company, saved);
  await imported.confirm({
    company,
    draftId: saved.id,
    revision: saved.revision,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/** Side-table and GL reads on the test's ledger. */
export function fxSettlementReads(env: InventoryTestLedger) {
  const steps = fxSteps(env);
  const settlementRows = (settlementId: string) =>
    steps.rows<SettlementRow>(
      `SELECT item_id itemId, hist_acc_minor hist, unrealized_acc_minor unrealized, paid_acc_minor paid,
        discount_acc_minor discount, realized_acc_minor realized
       FROM fx_settlement_amounts WHERE settlement_id=? ORDER BY item_id`,
      settlementId,
    );
  const actionRows = (actionId: string) =>
    steps.rows(
      `SELECT item_id itemId, hist_acc_minor hist, unrealized_acc_minor unrealized, realized_acc_minor realized
       FROM fx_action_item_amounts WHERE action_id=? ORDER BY item_id`,
      actionId,
    );
  /** Release and restore rows of `sourceId` (settlements and actions), by item and account. */
  const releases = (sourceId: string) =>
    steps.rows(
      `SELECT item_id itemId, source_kind kind, pl_account account, amount_acc_minor amount
       FROM fx_unrealized_entries WHERE source_id=? ORDER BY item_id, pl_account`,
      sourceId,
    );
  /** U per bucket account of `itemId`, zero buckets omitted. */
  const buckets = async (itemId: string) =>
    Object.fromEntries(
      (
        await steps.rows<{ account: string; amount: number }>(
          `SELECT pl_account account, sum(amount_acc_minor) amount FROM fx_unrealized_entries
           WHERE item_id=? GROUP BY pl_account HAVING sum(amount_acc_minor)<>0`,
          itemId,
        )
      ).map(({ account, amount }) => [account, amount]),
    );
  /** H₀ less every H share consumed by settlements and actions. */
  const heldLeft = async (itemId: string) =>
    (
      await steps.rows<{ held: number }>(
        `SELECT f.gross_acc_minor
          - coalesce((SELECT sum(hist_acc_minor) FROM fx_settlement_amounts s WHERE s.item_id=f.item_id),0)
          - coalesce((SELECT sum(hist_acc_minor) FROM fx_action_item_amounts a WHERE a.item_id=f.item_id),0) held
         FROM fx_item_amounts f WHERE f.item_id=?`,
        itemId,
      )
    )[0]?.held;
  /** Net GL balance (debit − credit) of `account`. */
  const glBalance = async (account: string) =>
    (
      await steps.rows<{ net: number }>(
        "SELECT coalesce(sum(debit_minor-credit_minor),0) net FROM journal_lines WHERE account_code=?",
        account,
      )
    )[0]?.net;
  /** [account, debit, credit] of every line of `entryId`, in line order. */
  const journal = async (entryId: string) =>
    (await steps.entryLines(entryId)).map(({ account, debit, credit }) => [account, debit, credit]);

  return {
    settlementRows,
    actionRows,
    releases,
    buckets,
    heldLeft,
    glBalance,
    journal,
  };
}
