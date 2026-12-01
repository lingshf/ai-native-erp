// FX-06 acceptance 10: AP and AR reconcile with no difference after each step, and the U fixture's
// journal (not a TRADE source) stays in otherSourceMinor at exactly the fixture amounts.
import { beforeEach, expect } from "vitest";
import { company } from "./fx-trade-fixture.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";

/** otherSourceMinor by control account where it is not 0, after checking every difference is 0. */
export async function reconciled(env: InventoryTestLedger) {
  const { rows } = await env.ledger.service.reconciliation(company);
  expect(rows.map((row) => [row.account, row.differenceMinor])).toEqual(
    rows.map((row) => [row.account, 0]),
  );
  return Object.fromEntries(
    rows
      .filter((row) => row.otherSourceMinor !== 0)
      .map((row) => [row.account, row.otherSourceMinor]),
  );
}

/** The running U fixture amounts by control account, cleared before each test, and the checkpoint. */
export function reconciliationCheckpoints(env: InventoryTestLedger) {
  const fixture: Record<string, number> = {};
  beforeEach(() => {
    for (const account of Object.keys(fixture)) delete fixture[account];
  });
  return {
    /** Adds a fixture's signed (debit − credit) amount on `controlAccount`. */
    addFixture(controlAccount: string, signed: number) {
      const total = (fixture[controlAccount] ?? 0) + signed;
      if (total === 0) delete fixture[controlAccount];
      else fixture[controlAccount] = total;
    },
    check: async () => expect(await reconciled(env)).toEqual(fixture),
  };
}
