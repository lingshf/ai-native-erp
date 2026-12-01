// FX-04 acceptance 6 and 7 (FX-AC-13, FX-AC-18): a foreign item without its side row stops the
// reconciliation and the ageing reads with FX_ITEM_SOURCE_MISSING — through the real worker
// executor and over HTTP — instead of being read at rate 1; other parties' reads are unaffected.
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { errorSchema } from "@erp/core/contracts";
import { createApi } from "../src/http/index.ts";
import { insertFxItemAmounts } from "../src/storage/fx-amounts.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import {
  addForeignItem,
  rawConnection,
  usdRate,
  withoutTrigger,
  withRaw,
} from "./support/fx-amounts-fixture.ts";
import { foreignLedgers } from "./support/fx-amounts-ledger.ts";

const company = "DEFAULT";
const month = "2026-07";
const foreignLedger = foreignLedgers("source-missing");
const sideRow = (itemId: string) => ({
  itemId,
  ...usdRate,
  grossAccMinor: 90000,
  netAccMinor: 90000,
  taxAccMinor: 0,
});

/** Deletes the rows of `ids` from `table` with its no-delete trigger dropped. */
function deleteRows(db: Parameters<typeof withoutTrigger>[0], table: string, ids: string[]) {
  const marks = ids.map(() => "?").join(",");
  withoutTrigger(db, `${table}_no_delete`, () =>
    db.prepare(`DELETE FROM ${table} WHERE item_id IN(${marks})`).run(...ids),
  );
}

/**
 * P2 (V2): one valid USD advance (no document to read) and one CNY item, its report read before P1 exists. P1 (V1): 22 USD
 * items whose side rows are written, a report page taken for its cursor, then the rows deleted.
 */
async function ledgerWithMissingSources() {
  const filename = await foreignLedger(`${randomUUID()}.sqlite`);
  const p2 = await withRaw(filename, async (db) => {
    const item = addForeignItem(db, { party: "V2", kind: "advance" });
    addForeignItem(db, { party: "V2", currency: "CNY" });
    await insertFxItemAmounts(rawConnection(db), company, [sideRow(item)]);
    return item;
  });
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  onTestFinished(() => executor.close());
  const docs = executor.services().tradeDocs;
  const p2Report = await docs.report(company, { month, party: "V2", limit: 100 });
  const p1 = await withRaw(filename, async (db) => {
    const items = Array.from({ length: 22 }, () => addForeignItem(db));
    await insertFxItemAmounts(rawConnection(db), company, items.map(sideRow));
    return items;
  });
  const page = await docs.report(company, { month, party: "V1", limit: 5 });
  await withRaw(filename, (db) => deleteRows(db, "fx_item_amounts", p1));
  const missing = (ids: string[]) => ({
    reason: "FX_ITEM_SOURCE_MISSING",
    params: { itemIds: [...ids].sort().slice(0, 20).join(","), count: String(ids.length) },
  });
  return { filename, executor, docs, p1, p2, p2Report, page, missing };
}

describe("FX_ITEM_SOURCE_MISSING through the worker executor", () => {
  it("names the first 20 missing items, spares other parties and clears once they are gone", async () => {
    const { filename, docs, p1, p2, p2Report, page, missing } = await ledgerWithMissingSources();
    const all = missing(p1);
    expect(page.nextCursor).toBeTruthy();
    await expect(docs.reconciliation(company, month)).rejects.toMatchObject(all);
    await expect(docs.report(company, { month, party: "V1", limit: 5 })).rejects.toMatchObject(all);
    const next = { cursor: page.nextCursor as string, snapshot: page.snapshot };
    await expect(
      docs.report(company, { month, party: "V1", limit: 5, ...next }),
    ).rejects.toMatchObject(all);
    expect(await docs.report(company, { month, party: "V2", limit: 100 })).toEqual(p2Report);
    const one = p1[7] as string;
    await expect(docs.itemDetail(company, one, month)).rejects.toMatchObject(missing([one]));
    await expect(docs.itemDetail(company, p2, month)).resolves.toMatchObject({
      current: { itemId: p2 },
    });

    await withRaw(filename, (db) => {
      for (const table of ["trade_control_segments", "trade_invoice_terms", "open_items"])
        deleteRows(db, table, p1);
      deleteRows(db, "trade_item_sources", p1);
    });
    await expect(docs.reconciliation(company, month)).resolves.toMatchObject({ company });
    await expect(docs.report(company, { month, party: "V1", limit: 5 })).resolves.toMatchObject({
      company,
    });
  });
});

describe("FX_ITEM_SOURCE_MISSING over HTTP", () => {
  it("answers the three reads with 409 and the contract's error shape", async () => {
    const { executor, p1, missing } = await ledgerWithMissingSources();
    const api = await createApi({
      environment: { ERP_PORT: "0" },
      allowPortZero: true,
      webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
      ...executor.services(),
      logError: () => undefined,
    });
    onTestFinished(() => api.close());
    const host = new URL(await api.listen()).host;
    const root = "/api/v1/trade/reports";
    const one = p1[0] as string;
    const reads: [string, string[]][] = [
      [`${root}/reconciliation?company=${company}&month=${month}`, p1],
      [`${root}/open-items?company=${company}&month=${month}&party=V1`, p1],
      [`${root}/open-items/${one}?company=${company}&month=${month}`, [one]],
    ];
    for (const [url, ids] of reads) {
      const response = await api.app.inject({ method: "GET", url, headers: { host } });
      expect(response.statusCode, url).toBe(409);
      const body = errorSchema.parse(response.json());
      const { params } = missing(ids);
      expect(body.code).toBe("CONFLICT");
      expect(body.params).toEqual({ reason: "FX_ITEM_SOURCE_MISSING", ...params });
      expect(body.fieldErrors.map(({ messageKey }) => messageKey)).toEqual([
        "api.error.fx.itemSourceMissing",
      ]);
    }
  });
});
