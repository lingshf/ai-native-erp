// INV-11: cancelling return credits (§15.7), confirm-time re-planning (§15.8), the unsupported
// cases (§15.10) and the open-item stock lines (§15.11). Fixtures use fixed ids and dates.
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import type { MasterDataRepository } from "@erp/core/application";
import { openItemQueries } from "../../src/storage/trade-document-open-items.ts";
import type { Connection } from "../../src/storage/types.ts";
import {
  fixedId,
  inventoryRejection,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { journalOf, returned, returnSteps } from "../support/inventory-returns.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const env = useInventoryLedger("erp-inv11c");
const { ledger } = env;
const {
  purchase,
  sale,
  creditCommand,
  confirmWith,
  creditOn,
  cancelCreditOn,
  cancelOn,
  returnMovements,
  layerRemaining,
  snapshot,
  withRepository,
  expectReconciled,
} = returnSteps(env);
const cancelOrder = (laterDocuments: number[], laterCredits: number[] = []) =>
  inventoryRejection("INVENTORY_CANCEL_ORDER", "itemId", {
    laterDocuments: laterDocuments.map(fixedId).join(","),
    ...(laterCredits.length ? { laterCredits: laterCredits.map(fixedId).join(",") } : {}),
  });
const swapped = (lines: { account: string; debit: number; credit: number }[]) =>
  lines.map(({ account, debit, credit }) => ({ account, debit: credit, credit: debit }));
const kinds = async () => ((await returnMovements()) as { kind: string }[]).map((row) => row.kind);

describe("INV-11 credit cancellation (real SQLite)", () => {
  it("credit cancel of a purchase return adds the cost back to its layer and reverses the journal", async () => {
    await purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "10.00")]);
    const initial = await layerRemaining();
    const credit = await creditOn(1, 100, "2026-02-02", [returned("L1", "3")]);
    const { preview } = await cancelCreditOn(100, 1, 101, "2026-02-03");
    expect(journalOf(preview)).toEqual(swapped(journalOf(credit.preview)));
    expect(await kinds()).toEqual(["purchase_return", "purchase_return_reversal"]);
    expect(await layerRemaining()).toEqual(initial);
    await expectReconciled(["2026-02-02", "2026-02-03"]);
    await cancelOn(fixedId(1), 102, "2026-02-04");
  });

  it("credit cancel of a sales return empties its new layer and is refused after a later invoice", async () => {
    await purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "10.00")]);
    await sale(2, "2026-02-02", [stockLine("L1", "BOLT", "5", "20.00")]);
    await creditOn(2, 100, "2026-02-03", [returned("L1", "2")]);
    await purchase(3, "2026-02-04", [stockLine("L1", "BOLT", "1", "10.00")]);
    const before = await snapshot();
    await expect(cancelCreditOn(100, 2, 101, "2026-02-05")).rejects.toEqual(cancelOrder([3]));
    expect(await snapshot()).toEqual(before);
    await expect(cancelOn(fixedId(2), 102, "2026-02-05")).rejects.toMatchObject({
      issue: { path: "itemId", rule: "reference" },
    });

    await cancelOn(fixedId(3), 103, "2026-02-05");
    await cancelCreditOn(100, 2, 104, "2026-02-05");
    const salesReturnLayer = (await layerRemaining()).find((layer) => layer.sequence === 3);
    expect(salesReturnLayer).toMatchObject({
      remaining_quantity_micros: 0,
      remaining_cost_minor: 0,
    });
    await expectReconciled(["2026-02-03", "2026-02-04", "2026-02-05"]);
  });

  it("same invoice two returns are cancelled newest first, then the invoice can be cancelled", async () => {
    await purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "10.00")]);
    const initial = await layerRemaining();
    await creditOn(1, 100, "2026-02-02", [returned("L1", "2")]);
    await creditOn(1, 101, "2026-02-03", [returned("L1", "3")]);
    await expect(cancelCreditOn(100, 1, 102, "2026-02-04")).rejects.toEqual(cancelOrder([], [101]));
    await cancelCreditOn(101, 1, 103, "2026-02-04");
    await cancelCreditOn(100, 1, 104, "2026-02-04");
    expect(await layerRemaining()).toEqual(initial);
    await cancelOn(fixedId(1), 105, "2026-02-05");
    expect((await layerRemaining())[0]).toMatchObject({ remaining_quantity_micros: 0 });
    await expectReconciled(["2026-02-04", "2026-02-05"]);
  });
});

describe("INV-11 confirm-time re-planning (real SQLite)", () => {
  /** Previews A (return 3 of the second purchase), sells B, then confirms A on the preview. */
  async function previewReturnThenSell(soldByB: string) {
    await purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "10.00")]);
    await purchase(2, "2026-02-01", [stockLine("L1", "BOLT", "10", "12.00")]);
    const a = await creditCommand(2, 100, "2026-02-02", [returned("L1", "3")]);
    const preview = await ledger.service.previewAction(a);
    await sale(3, "2026-02-02", [stockLine("L1", "BOLT", soldByB, "20.00")]);
    const before = await snapshot();
    return { confirmA: () => confirmWith(a, preview.fingerprint), preview, before };
  }

  it("C1: B takes only the older layer, A confirms at the previewed return cost", async () => {
    const { confirmA, preview } = await previewReturnThenSell("5");
    await confirmA();
    expect(await returnMovements()).toEqual([
      expect.objectContaining({
        kind: "purchase_return",
        cost_minor: preview.creditLines[0].returnCost,
      }),
    ]);
  });

  it("C2: B also takes from A's layer, A's confirm is stale and writes nothing", async () => {
    const { confirmA, before } = await previewReturnThenSell("12");
    await expect(confirmA()).rejects.toMatchObject({ code: "CONFLICT", issue: { rule: "stale" } });
    expect(await snapshot()).toEqual(before);
  });

  it("C3: B leaves too little in A's layer, A is refused as layer short before the fingerprint", async () => {
    const { confirmA, before } = await previewReturnThenSell("18");
    await expect(confirmA()).rejects.toEqual(
      inventoryRejection("INVENTORY_RETURN_LAYER_SHORT", "lines.0.quantity", {
        product: "BOLT",
        available: "2",
        required: "3",
      }),
    );
    expect(await snapshot()).toEqual(before);
  });
});

describe("INV-11 unsupported credits (real SQLite)", () => {
  /** Expects `command`'s preview to be refused with `rejection` and to write nothing. */
  async function expectRefused(command: Promise<object>, rejection: object) {
    const before = await snapshot();
    await expect(ledger.service.previewAction(await command)).rejects.toMatchObject(rejection);
    expect(await snapshot()).toEqual(before);
  }
  const RENT_AND_BOLT = [
    stockLine("L1", "RENT", "2", "5.00"),
    stockLine("L2", "BOLT", "2", "5.00"),
  ];

  it("unsupported (a): a price-only credit on a stock line asks for a physical return", async () => {
    await purchase(1, "2026-02-01", RENT_AND_BOLT);
    await expectRefused(
      creditCommand(1, 100, "2026-02-02", [{ sourceLineId: "L2", quantity: "1" }]),
      inventoryRejection("INVENTORY_CREDIT_UNSUPPORTED", "lines.0.sourceLineId"),
    );
  });

  it("unsupported (b): movement on a non-stock line, or another movement value, is a shape error", async () => {
    await purchase(1, "2026-02-01", RENT_AND_BOLT);
    const shape = { issue: { path: "lines.0.movement", rule: "shape" } };
    await expectRefused(creditCommand(1, 100, "2026-02-02", [returned("L1", "1")]), shape);
    const other = { sourceLineId: "L2", quantity: "1", movement: "swap" as "return" };
    await expectRefused(creditCommand(1, 101, "2026-02-02", [other]), shape);
  });

  it("unsupported (c): a credit on an opening item keeps the existing D30 refusal", async () => {
    await purchase(1, "2026-02-01", RENT_AND_BOLT);
    markOpeningItem(ledger.filename, fixedId(1));
    const withoutDocument = (repo: MasterDataRepository) =>
      new Proxy(repo, {
        get(target, key, receiver) {
          if (key === "tradeDocument") return async () => null;
          return Reflect.get(target, key, receiver);
        },
      });
    await withRepository(withoutDocument, () =>
      expectRefused(creditCommand(1, 100, "2026-02-02", [returned("L2", "1")]), {
        issue: { path: "invoiceId", rule: "reference" },
      }),
    );
  });

  it("unsupported (d): a credit on a cancelled invoice keeps the existing refusal", async () => {
    await purchase(1, "2026-02-01", RENT_AND_BOLT);
    await cancelOn(fixedId(1), 99, "2026-02-02");
    await expectRefused(creditCommand(1, 100, "2026-02-03", [returned("L2", "1")]), {
      issue: { path: "itemId", rule: "reference" },
    });
  });
});

describe("INV-11 open items stock lines (real SQLite)", () => {
  it("open items stock lines list an invoice's stock lines in one extra read per page", async () => {
    await purchase(1, "2026-02-01", [
      stockLine("L1", "RENT", "2", "5.00"),
      stockLine("L2", "BOLT", "2", "5.00"),
      stockLine("L3", "NUT", "2", "1.00"),
    ]);
    await purchase(2, "2026-02-01", [stockLine("L1", "RENT", "1", "5.00")]);
    await creditOn(1, 100, "2026-02-02", [returned("L2", "1")]);
    await cancelCreditOn(100, 1, 101, "2026-02-03");
    const queries: string[] = [];
    const page = await withReadonly(ledger.filename, (raw) => {
      const db = {
        query: async (sql: string, values: readonly unknown[] = []) => {
          queries.push(sql);
          return raw.prepare(sql).all(...values) as Record<string, unknown>[];
        },
      } as Pick<Connection, "query">;
      return openItemQueries(db).openItemPage("DEFAULT", { limit: 50 });
    });
    const stock = Object.fromEntries(page.items.map((item) => [item.itemId, item.stockLines]));
    expect(stock).toEqual({
      [fixedId(1)]: ["L2", "L3"],
      [fixedId(2)]: [],
      [fixedId(100)]: [],
    });
    expect(queries).toHaveLength(3);
  });
});

/** D30 marker for a legacy opening item, as the M2-03b import writes it. */
function markOpeningItem(filename: string, itemId: string) {
  const raw = new Database(filename);
  try {
    raw.exec(
      `INSERT INTO legacy_import_runs(id,tool,snapshot_sha,choices,migration_version,status,created_at)
       VALUES('RUN-OI','legacy.import.v2','"0"','{}',19,'reconciled','2026-01-01T00:00:00Z')`,
    );
    raw
      .prepare(
        "INSERT INTO legacy_refs VALUES('enterprise','opening_items','OI-1',?,'RUN-OI','{}')",
      )
      .run(itemId);
  } finally {
    raw.close();
  }
}
