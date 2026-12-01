// FX-12 acceptance 3, 4 and 5: the U balances equal the U journal's signed sums after every
// committed write and inside and after a rolled-back one; every changed read point equals its
// journal-derived value at cutoffs before, on and after the runs (support/fx-unrealized-oracle.ts);
// cancelling the latest run restores the previous run, and a later run builds on it.
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { insertFxUnrealizedEntries } from "../src/storage/fx-amounts.ts";
import { rawConnection } from "./support/fx-amounts-fixture.ts";
import { goldenLedger, seedGoldenTemplate } from "./support/fx-revaluation-golden.ts";
import { fxRejection, fxRevaluationSteps } from "./support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company } from "./support/fx-trade-fixture.ts";
import { historyReads } from "./support/fx-unrealized-history.ts";
import { unrealizedConsistency, unrealizedReads } from "./support/fx-unrealized-oracle.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";
import { withReadonly } from "./support/trade-ledger.ts";

type Env = ReturnType<typeof useInventoryLedger>;
const consistent = async (env: Env) => {
  const state = await withReadonly(env.ledger.filename, unrealizedConsistency);
  expect(state.balances).toEqual(state.journal);
  expect(state.zeroBalances).toBe(0);
  return state;
};
const readsAt = async (env: Env, cutoffs: string[]) => {
  const seen = { guarded: 0, buckets: 0 };
  for (const cutoff of cutoffs) {
    const { actual, expected } = await withReadonly(env.ledger.filename, (raw) =>
      unrealizedReads(raw, company, cutoff),
    );
    expect({ cutoff, ...actual }).toEqual({ cutoff, ...expected });
    seen.guarded += expected.guard === null ? 0 : 1;
    seen.buckets += Object.values(expected.items).filter((item) => item.buckets.length).length;
  }
  const history = await withReadonly(env.ledger.filename, (raw) => historyReads(raw, company));
  expect(history.actual).toEqual(history.expected);
  // Not vacuous: some cutoff precedes a run, some item carries U, and some run wrote U and lines.
  expect(seen.guarded).toBeGreaterThan(0);
  expect(seen.buckets).toBeGreaterThan(0);
  expect(Object.values(history.expected.runs).flat()).not.toHaveLength(0);
  expect(Object.values(history.expected.lines)).not.toHaveLength(0);
  return history.expected.sources;
};
/** The source kinds that wrote U rows. */
const kindsOf = (state: ReturnType<typeof unrealizedConsistency>) =>
  [...new Set(state.entries.map((row) => String(row.source_kind)))].sort();

describe("FX-12 U storage on the FX-11 golden ledger (acceptance 3, 4)", () => {
  const env = useInventoryLedger("erp-fx12-golden", seedGoldenTemplate);
  const steps = fxRevaluationSteps(env);
  const ledger = goldenLedger(env, steps);
  const D = "2026-08-31";
  const cutoffs = ["2026-07-15", "2026-07-30", "2026-07-31", "2026-08-15", D, "2026-09-30"];
  /** The golden ledger's July (without the volume-only seeded items) and its closing rates. */
  async function july() {
    await steps.saveSettings(1, "2026-07-01");
    await steps.useCash("REC", "1010");
    const jpy = { validFrom: "2026-07-15", rate: "0.6", factor: 100 };
    await steps.addRate({ type: "spot", currency: "JPY", ...jpy });
    const items = await ledger.postItems();
    await ledger.julyActions(items);
    await steps.closing("2026-07-31", "0.92");
    await steps.closing("2026-07-31", "0.62", "JPY");
    return items;
  }

  it("keeps balances equal to the journal and every read equal at any cutoff", async () => {
    const items = await july();
    const prior = (await steps.revalue("items", "2026-07-31")).receipt.runId as string;
    const afterPrior = await consistent(env);
    expect(afterPrior.balances.length).toBeGreaterThan(0);
    await steps.cancelRun(prior, "2026-07-31");
    expect((await consistent(env)).balances).toEqual([]);
    await steps.revalue("items", "2026-07-31");
    expect((await consistent(env)).balances).toEqual(afterPrior.balances);
    await ledger.augustActivity(items, () => consistent(env));
    await steps.closing(D, "0.95");
    await steps.closing(D, "0.62", "JPY");
    await steps.revalue("items", D);
    await consistent(env);
    await steps.revalue("cash", D);
    // Revaluations, settlements and actions all wrote U, and their readers read it back.
    expect(kindsOf(await consistent(env))).toEqual(["action", "revaluation", "settlement"]);
    const sources = Object.entries(await readsAt(env, cutoffs));
    const written = sources.filter(([, rows]) => (rows as unknown[]).length).map(([key]) => key);
    for (const kind of ["settlement", "action"])
      expect(written.filter((key) => key.startsWith(`${kind}:`))).not.toHaveLength(0);
  });

  it("keeps balances equal to the journal inside and after a rolled-back write", async () => {
    await july();
    await steps.revalue("items", "2026-07-31");
    const before = await consistent(env);
    const [zeroed, grown] = before.balances;
    expect(grown).toBeDefined();
    const raw = new Database(env.ledger.filename);
    const row = (balance: typeof zeroed, amountAccMinor: number) => ({
      itemId: String(balance?.item_id),
      sourceKind: "revaluation" as const,
      sourceId: "fx12-rollback",
      plAccount: String(balance?.pl_account),
      dimensionKey: String(balance?.dimension_key),
      effectiveDate: "2026-08-01",
      amountAccMinor,
    });
    try {
      raw.exec("BEGIN");
      await insertFxUnrealizedEntries(rawConnection(raw), company, [
        row(zeroed, -Number(zeroed?.amount)),
        row(grown, 7),
      ]);
      const inside = unrealizedConsistency(raw);
      expect(inside.balances).toEqual(inside.journal);
      expect(inside.balances).toHaveLength(before.balances.length - 1);
      expect(inside.zeroBalances).toBe(0);
      // A rejected row write leaves the balances as they were.
      await expect(
        insertFxUnrealizedEntries(rawConnection(raw), company, [row(zeroed, 5)]),
      ).rejects.toThrow(/UNIQUE constraint failed: fx_unrealized_entries/u);
      expect(unrealizedConsistency(raw)).toEqual(inside);
      raw.exec("ROLLBACK");
    } finally {
      raw.close();
    }
    expect(await consistent(env)).toEqual(before);
  });
});

describe("FX-12 U balances add exactly (acceptance 4)", () => {
  const env = useInventoryLedger("erp-fx12-exact", seedFxSettlementTemplate);
  const steps = fxRevaluationSteps(env);
  const max = Number.MAX_SAFE_INTEGER;
  /** Writes `amounts` as U of `item` on one balance key, one `batch` source each, atomically. */
  async function write(item: string, batch: string, amounts: number[]) {
    const raw = new Database(env.ledger.filename);
    const entries = amounts.map((amountAccMinor, index) => ({
      itemId: item,
      sourceKind: "revaluation" as const,
      sourceId: `fx12-${batch}-${index}`,
      plAccount: "6611",
      dimensionKey: "",
      effectiveDate: "2026-07-31",
      amountAccMinor,
    }));
    try {
      raw.exec("BEGIN");
      await insertFxUnrealizedEntries(rawConnection(raw), company, entries);
      raw.exec("COMMIT");
    } catch (error) {
      raw.exec("ROLLBACK");
      throw error;
    } finally {
      raw.close();
    }
  }

  it("keeps a balance equal to the journal's exact sum where a float sum is off", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const item = await steps.receivable("2026-07-02", "0.9");
    // max + 2 is not a safe integer: summed as floats, max + 2 - max is 1.
    expect(max + 2 - max).toBe(1);
    await write(item, "exact", [max, 2, -max]);
    const state = await consistent(env);
    expect(state.balances).toMatchObject([{ item_id: item, amount: 2n }]);
  });

  it("rejects an addition that overflows and leaves every row as it was", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const item = await steps.receivable("2026-07-02", "0.9");
    await write(item, "first", [1]);
    const before = await consistent(env);
    // 1,100 × max exceeds 2⁶³ − 1 only in the third batch of 500, after two exact additions.
    await expect(write(item, "overflow", Array(1_100).fill(max))).rejects.toThrow(
      /CHECK constraint failed/u,
    );
    expect(await consistent(env)).toEqual(before);
  });
});

describe("FX-12 cancel restores the previous run (acceptance 5)", () => {
  const env = useInventoryLedger("erp-fx12-cancel", seedFxSettlementTemplate);
  const steps = fxRevaluationSteps(env);

  it("keeps balances equal to the journal after every committed operation", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const kept = await steps.receivable("2026-07-02", "0.9");
    const paid = await steps.receivable("2026-07-03", "0.9");
    const acted = await steps.receivable("2026-07-04", "0.9");
    await steps.closing("2026-07-31", "0.92");
    await steps.closing("2026-08-31", "0.93");
    await steps.rate("2026-08-05", "0.93");
    const latestRun = async () => (await steps.service().runs(company)).items[0]?.runId as string;
    const operations = [
      () => steps.cancel(acted, "2026-07-20"),
      () => steps.revalue("items", "2026-07-31"),
      () => steps.settle("AR", "C1", "USD", "2026-08-05", [[paid, 40000]]),
      () => steps.revalue("items", "2026-08-31"),
      async () => steps.cancelRun(await latestRun(), "2026-09-01"),
      () => steps.settle("AR", "C1", "USD", "2026-09-02", [[kept, 100000]]),
    ];
    const withU = new Set<string>();
    for (const operation of operations) {
      await operation();
      for (const row of (await consistent(env)).journal) withU.add(String(row.item_id));
    }
    expect([...withU].sort()).toEqual([kept, paid].sort());
  });

  it("restores R1 after cancelling R2, then R3 revalues from R1's carrying amount", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const id = await steps.receivable("2026-07-02", "0.9");
    await steps.closing("2026-07-31", "0.92");
    await steps.closing("2026-08-31", "0.93");
    await steps.closing("2026-09-10", "0.95");
    await steps.revalue("items", "2026-07-31");
    expect(await steps.buckets(id)).toEqual({ 6611: 2000 });
    const afterR1 = await consistent(env);
    const r2 = (await steps.revalue("items", "2026-08-31")).receipt.runId as string;
    expect(await steps.buckets(id)).toEqual({ 6611: 3000 });
    await steps.cancelRun(r2, "2026-09-01");
    expect(await steps.buckets(id)).toEqual({ 6611: 2000 });
    expect((await consistent(env)).balances).toEqual(afterR1.balances);
    await expect(steps.preview("items", "2026-08-31")).rejects.toEqual(
      fxRejection("FX_REVALUATION_NOT_LATEST", expect.anything()),
    );
    const r3 = await steps.revalue("items", "2026-09-10");
    expect(r3.preview.objectCount).toBe(1);
    expect(await steps.runEntries(r3.receipt.runId as string)).toMatchObject([
      { item: id, account: "6611", amount: 3000, day: "2026-09-10" },
    ]);
    expect(await steps.buckets(id)).toEqual({ 6611: 5000 });
    await expect(steps.preview("items", "2026-09-10")).rejects.toEqual(
      fxRejection("FX_REVALUATION_DUPLICATE", { revaluationDate: "2026-09-10" }),
    );
    await consistent(env);
    await readsAt(env, ["2026-07-30", "2026-07-31", "2026-08-31", "2026-09-01", "2026-09-10"]);
  });
});
