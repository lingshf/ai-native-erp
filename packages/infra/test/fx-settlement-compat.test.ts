// FX-06 acceptance 11: accounting-currency settlements and actions keep the base fingerprints and
// receipts, and the receipts base 8b3cfa9 persisted replay on the head byte for byte, writing
// nothing. `fixtures/fx-06-base.json` holds the envelopes, responses and rows written when
// support/fx-compat-commands.ts ran on the base; the FX-05 seed keeps the chart of the base.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  insertRows,
  type TableRows,
  tableRows,
} from "../../core/test/application/tax-base-rows.ts";
import { confirmFixed, type FixedConfirm, runFixedCommands } from "./support/fx-compat-commands.ts";
import { seedFxTradeTemplate } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

interface BaseCase {
  readonly name: string;
  readonly envelope: FixedConfirm["envelope"];
  readonly response: string;
}
const base = JSON.parse(
  readFileSync(new URL("./fixtures/fx-06-base.json", import.meta.url), "utf8"),
) as { base: string; cases: readonly BaseCase[]; rows: TableRows };
const env = useInventoryLedger("erp-fx06-compat", seedFxTradeTemplate);

describe("FX-06 accounting-currency compatibility (acceptance 11)", () => {
  it("previews and confirms the fixed commands to the base envelopes and responses", async () => {
    const results = await runFixedCommands(env);
    expect(
      Object.entries(results).map(([name, { envelope, receipt }]) => ({
        name,
        envelope,
        response: JSON.stringify(receipt),
      })),
    ).toEqual(base.cases);
  });

  it("replays every receipt the base persisted to the same bytes, writing nothing", async () => {
    // A seal checks turnover against the latest sealed entry, so entries go before their seals.
    const { journal_entries, ...others } = base.rows;
    insertRows(env.ledger.filename, { journal_entries, ...others } as TableRows);
    const before = tableRows(env.ledger.filename);
    for (const { envelope, response } of base.cases)
      expect(JSON.stringify(await confirmFixed(env, envelope))).toBe(response);
    // Every committed write transaction, a replay too, advances the `write_seq` counter (sqlite.ts).
    const { write_seq: _, ...after } = tableRows(env.ledger.filename);
    const { write_seq: __, ...unchanged } = before;
    expect(after).toEqual(unchanged);
  });
});
