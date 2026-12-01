// INV-17a AC9, AC11 and AC15: what approval commits — once, only on an unchanged plan, within
// the journal size limit — and that a failure inside the write transaction leaves nothing.
import Database from "better-sqlite3";
import type {
  InventoryCountScope,
  InventoryCountStore,
} from "@erp/core/application/inventory-counts";
import { DimensionService } from "@erp/core/application";
import { DomainError } from "@erp/core/domain";
import { describe, expect, it } from "vitest";
import {
  countSteps,
  inventoryRejection,
  seedInventoryTemplate,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { returnSteps } from "../support/inventory-returns.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const env = useInventoryLedger("erp-inv17a-commit", (file) => seedInventoryTemplate(file, "100"));
const { purchase, sale, snapshot } = returnSteps(env);
const { service, submitCount, approval, approveCount, cancelCount, countRows } = countSteps(env);
const bolt = (countedQuantity: string, surplusCost?: string) => [
  { product: "BOLT", countedQuantity, ...(surplusCost === undefined ? {} : { surplusCost }) },
];
/** Counts and contents of every table a count, its movements or its journal can write. */
const allRows = async () => ({
  ledger: await snapshot(),
  counts: await countRows(),
  journals: await withReadonly(env.ledger.filename, (raw) => ({
    entries: raw.prepare("SELECT * FROM journal_entries ORDER BY 1,2").all(),
    lines: raw.prepare("SELECT * FROM journal_lines ORDER BY 1,2,3").all(),
  })),
});
/** Previews on `day`, lets `change` move the book after the count date, then approves. */
async function approveAfter(countId: string, day: string, change: () => Promise<unknown>) {
  const { fingerprint } = await service().previewApprove(approval(countId, day));
  await change();
  const before = await allRows();
  const attempt = () => service().approve({ ...approval(countId, day), fingerprint });
  return { attempt, before };
}
const stale = expect.objectContaining({
  code: "CONFLICT",
  issue: expect.objectContaining({ path: "fingerprint", rule: "stale" }),
});

describe("INV-17a fingerprint (real SQLite)", () => {
  it("fingerprint: C1 posts once; approving again is INVENTORY_COUNT_STATE with no writes", async () => {
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    await submitCount("count-1", "2026-06-03", bolt("8"));
    expect(await approveCount("count-1", "2026-06-03")).toMatchObject({ state: "posted" });
    const posted = await allRows();
    expect(posted.ledger.counts).toMatchObject({ journal_entries: 2 });
    await expect(approveCount("count-1", "2026-06-03")).rejects.toEqual(
      inventoryRejection("INVENTORY_COUNT_STATE", "countId", {
        state: "posted",
        action: "approve",
      }),
    );
    expect(await allRows()).toEqual(posted);
  });

  it("fingerprint: C2 a new receipt moves the latest layer; an issue moves the earliest — both stale", async () => {
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    await purchase(2, "2026-06-02", [stockLine("L1", "BOLT", "10", "1.30")]);
    await submitCount("surplus", "2026-06-03", bolt("21"));
    await submitCount("shortage", "2026-06-03", bolt("18"));
    const receipt = await approveAfter("surplus", "2026-06-05", () =>
      purchase(3, "2026-06-04", [stockLine("L1", "BOLT", "1", "1.50")]),
    );
    await expect(receipt.attempt()).rejects.toEqual(stale);
    expect(await allRows()).toEqual(receipt.before);
    const issue = await approveAfter("shortage", "2026-06-05", () =>
      sale(4, "2026-06-04", [stockLine("L1", "BOLT", "9", "2.00")]),
    );
    await expect(issue.attempt()).rejects.toEqual(stale);
    expect(await allRows()).toEqual(issue.before);
  });

  it("fingerprint: C3 a shortage beyond the open layers is INSUFFICIENT_STOCK with no writes", async () => {
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    await submitCount("count-1", "2026-06-03", bolt("8"));
    const drained = await approveAfter("count-1", "2026-06-05", () =>
      sale(2, "2026-06-04", [stockLine("L1", "BOLT", "10", "2.00")]),
    );
    await expect(drained.attempt()).rejects.toEqual(
      inventoryRejection("INSUFFICIENT_STOCK", "lines.0.countedQuantity", {
        product: "BOLT",
        availableQuantity: "0",
        requiredQuantity: "2",
      }),
    );
    expect(await allRows()).toEqual(drained.before);
  });
});

describe("INV-17a edge (real SQLite)", () => {
  it("edge: approving and cancelling a count without differences writes only its events", async () => {
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    await submitCount("count-1", "2026-06-03", bolt("10"));
    const { ledger, journals } = await allRows();
    expect(await service().previewApprove(approval("count-1", "2026-06-03"))).toMatchObject({
      journal: null,
    });
    await approveCount("count-1", "2026-06-03");
    await cancelCount("count-1", "2026-06-04");
    expect(await allRows()).toMatchObject({ ledger, journals });
    expect((await countRows()).inventory_count_events).toEqual([
      expect.objectContaining({ kind: "approved", journal_id: null }),
      expect.objectContaining({ kind: "cancelled", journal_id: null }),
    ]);
  });

  it("edge: a 500-line journal is accepted", async () => {
    await submitSurplusGrid("4000");
    const preview = await service().previewApprove(approval("count-1", "2026-06-03"));
    expect(preview.journal?.journals[0].lines).toHaveLength(500);
  });

  it("edge: a 501-line journal is refused with JOURNAL_TOO_LARGE and no writes", async () => {
    await submitSurplusGrid("5000");
    const before = await allRows();
    await expect(service().previewApprove(approval("count-1", "2026-06-03"))).rejects.toEqual(
      inventoryRejection("INVENTORY_COUNT_JOURNAL_TOO_LARGE", "lines", {
        lines: "501",
        limit: "500",
      }),
    );
    expect(await allRows()).toEqual(before);
  });
});

/**
 * Submits a surplus on P001…P251, each copied from BOLT. P001–P249 have their own PROJECT
 * value, giving 2 lines each (inventory, overage). P250 and P251 share X250 and their
 * inventory lines merge, so they give 2 lines when P251 credits overage to 4000 (500 total)
 * and 3 when it credits `lastOverage` 5000 instead (501 total).
 */
async function submitSurplusGrid(lastOverage: string) {
  await projectValues();
  const raw = new Database(env.ledger.filename);
  try {
    raw
      .prepare(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<251)
        INSERT INTO trade_products SELECT company_id, printf('P%03d', i), name, active, revision,
          valid_from, valid_to, type, expense_account, revenue_account, allowed_tax_codes,
          json_object('PROJECT', printf('X%03d', min(i, 250))), inventory_account, cogs_account,
          shrinkage_account, CASE WHEN i = 251 THEN ? ELSE overage_account END
        FROM trade_products JOIN n WHERE code='BOLT'`)
      .run(lastOverage);
  } finally {
    raw.close();
  }
  const lines = Array.from({ length: 251 }, (_, index) => ({
    product: `P${String(index + 1).padStart(3, "0")}`,
    countedQuantity: "1",
    surplusCost: "1.00",
  }));
  await submitCount("count-1", "2026-06-03", lines);
}

/** Dimension PROJECT with values X001–X250, valid through 2026. */
async function projectValues() {
  const range = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
  const dimensions = new DimensionService(env.store);
  await dimensions.save("DEFAULT", { ...range, kind: "dimension", code: "PROJECT", name: "P" });
  await dimensions.save("DEFAULT", {
    ...range,
    kind: "value",
    dimension: "PROJECT",
    code: "X001",
    name: "X001",
  });
  const raw = new Database(env.ledger.filename);
  try {
    raw.exec(`WITH RECURSIVE n(i) AS (SELECT 2 UNION ALL SELECT i+1 FROM n WHERE i<250)
      INSERT INTO dimension_values SELECT company_id, dimension_code, printf('X%03d', i), name,
        active, valid_from, valid_to, revision FROM dimension_values JOIN n WHERE value_code='X001'`);
  } finally {
    raw.close();
  }
}

/** The production store whose `write` hands `work` the scope `wrap` returns. */
const wrappedStore = (
  wrap: (repo: InventoryCountScope) => InventoryCountScope,
): InventoryCountStore => ({
  read: (work) => env.store.read(work),
  write: (work) => env.store.write((repo) => work(wrap(repo))),
});

describe("INV-17a rollback (real SQLite, D806)", () => {
  it("rollback: a failure after the last journal write rolls the whole approval back", async () => {
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    await submitCount("count-1", "2026-06-03", [
      { product: "BOLT", countedQuantity: "8" },
      { product: "NUT", countedQuantity: "1", surplusCost: "1.00" },
    ]);
    const boom = new DomainError("CONFLICT");
    const failing = countSteps(
      env,
      wrappedStore((repo) => ({
        ...repo,
        async insertJournalAudit(receipt) {
          await repo.insertJournalAudit(receipt);
          throw boom;
        },
      })),
    );
    const before = await allRows();
    await expect(failing.approveCount("count-1", "2026-06-03")).rejects.toBe(boom);
    expect(await allRows()).toEqual(before);
    expect(await approveCount("count-1", "2026-06-03")).toMatchObject({ state: "posted" });
  });

  it("rollback: a port write followed by a throw inside `write` leaves nothing", async () => {
    const before = await allRows();
    const boom = new DomainError("CONFLICT");
    const header = {
      company: "DEFAULT",
      countId: "count-1",
      number: "SC-000001",
      countDate: "2026-06-03",
      note: "",
      commandHash: "0".repeat(64),
      recordedAt: "2026-06-30T00:00:00.000Z",
    };
    const line = {
      lineNo: 1,
      product: "BOLT",
      bookQuantityMicros: 0,
      countedQuantityMicros: 0,
      surplusCostMinor: null,
    };
    await expect(
      env.store.write(async (repo) => {
        await repo.insertCount(header, [line]);
        throw boom;
      }),
    ).rejects.toBe(boom);
    expect(await allRows()).toEqual(before);
    expect(await submitCount("count-1", "2026-06-03", bolt("0"))).toMatchObject({
      number: "SC-000001",
    });
  });
});
