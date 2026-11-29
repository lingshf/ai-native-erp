// INV-06: the read-only inventory routes over the real service and a SQLite ledger holding the
// §5 example of design/inventory-design.md (receive 10, issue 4, reverse the issue).
import { randomUUID } from "node:crypto";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { type ApplicationServices, InventoryService } from "@erp/core/application";
import { createApi } from "../../src/http/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { postedTradeLedger } from "../support/inventory-fixture.ts";
import { seedInventoryExample } from "../support/inventory-page-fixture.ts";

let templateDirectory: string, template: string;
beforeAll(async () => {
  templateDirectory = await mkdtemp(join(tmpdir(), "erp-inv06-http-template-"));
  template = join(templateDirectory, "template.sqlite");
  await postedTradeLedger(template);
  await seedInventoryExample(template);
  // A full posted ledger exceeds the default hook timeout under a loaded full suite.
}, 60_000);
afterAll(async () => {
  if (templateDirectory) await rm(templateDirectory, { recursive: true, force: true });
});

async function inventoryService(): Promise<ApplicationServices["inventory"]> {
  const directory = await mkdtemp(join(tmpdir(), "erp-inv06-http-"));
  const filename = join(directory, "ledger.sqlite");
  await copyFile(template, filename);
  const store = createMasterDataStore({ filename });
  onTestFinished(async () => {
    await store.close();
    await rm(directory, { recursive: true, force: true });
  });
  return new InventoryService(store);
}

async function startApi(inventory?: ApplicationServices["inventory"]) {
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
    logError: () => undefined,
    ...(inventory ? { inventory } : {}),
  });
  onTestFinished(() => api.close());
  const host = new URL(await api.listen()).host;
  return async (url: string, method: "GET" | "POST" = "GET") => {
    const response = await api.server.inject({ method, url, headers: { host } });
    return { status: response.statusCode, body: response.json(), headers: response.headers };
  };
}

const root = "/api/v1/trade/inventory";
const units = (count: number) => count * 1_000_000;

describe("INV-06 inventory routes", () => {
  it("lists stock products only, with on-hand now, by prefix and in pages", async () => {
    const get = await startApi(await inventoryService());
    const all = await get(`${root}?company=DEFAULT`);
    expect(all.status, JSON.stringify(all.body)).toBe(200);
    expect(all.body).toEqual({
      items: [
        { product: "GADGET", name: "Fictional gadget", quantityMicros: 0, valueMinor: 0 },
        {
          product: "WIDGET",
          name: "Fictional widget",
          quantityMicros: units(10),
          valueMinor: 1000,
        },
      ],
      nextCursor: null,
    });
    const first = await get(`${root}?company=DEFAULT&limit=1`);
    expect(first.body).toMatchObject({ items: [{ product: "GADGET" }], nextCursor: "GADGET" });
    const second = await get(`${root}?company=DEFAULT&limit=1&cursor=GADGET`);
    expect(second.body).toMatchObject({ items: [{ product: "WIDGET" }], nextCursor: null });
    const prefixed = await get(`${root}?company=DEFAULT&prefix=WID`);
    expect(prefixed.body.items.map((item: { product: string }) => item.product)).toEqual([
      "WIDGET",
    ]);
  });

  it("answers the §5 example as of each day", async () => {
    const get = await startApi(await inventoryService());
    const asOf = async (day: string) =>
      (await get(`${root}/WIDGET?company=DEFAULT&asOf=${day}`)).body;
    expect(await asOf("2026-05-31")).toMatchObject({ quantityMicros: 0, valueMinor: 0 });
    expect(await asOf("2026-06-01")).toMatchObject({ quantityMicros: units(10), valueMinor: 1000 });
    expect(await asOf("2026-06-04")).toMatchObject({ quantityMicros: units(6), valueMinor: 600 });
    expect(await asOf("2026-06-05")).toMatchObject({ quantityMicros: units(10), valueMinor: 1000 });
    const listed = await get(`${root}?company=DEFAULT&asOf=2026-06-04&prefix=WIDGET`);
    expect(listed.body.items).toMatchObject([{ product: "WIDGET", quantityMicros: units(6) }]);
  });

  it("pages the signed movement ledger and carries the running balance across pages", async () => {
    const get = await startApi(await inventoryService());
    const url = `${root}/WIDGET/movements?company=DEFAULT&limit=2`;
    const first = await get(url);
    expect(first.status).toBe(200);
    expect(first.body.items).toMatchObject([
      { kind: "receipt", accountingDate: "2026-06-01", quantityMicros: units(10), costMinor: 1000 },
      {
        kind: "issue",
        quantityMicros: -units(4),
        costMinor: -400,
        balanceQuantityMicros: units(6),
      },
    ]);
    expect(first.body.nextCursor).toMatch(/^2026-06-03\.\d+$/u);
    const second = await get(`${url}&cursor=${first.body.nextCursor}`);
    expect(second.body).toMatchObject({
      items: [
        { kind: "issue_reversal", balanceQuantityMicros: units(10), balanceValueMinor: 1000 },
      ],
      nextCursor: null,
    });
    const cut = await get(`${root}/WIDGET/movements?company=DEFAULT&asOf=2026-06-04`);
    expect(cut.body.items.map((line: { kind: string }) => line.kind)).toEqual(["receipt", "issue"]);
  });

  it("lists open layers in FIFO order with their receipt day", async () => {
    const get = await startApi(await inventoryService());
    const layers = await get(`${root}/WIDGET/layers?company=DEFAULT`);
    expect(layers.status).toBe(200);
    expect(layers.body).toMatchObject({
      items: [
        {
          receivedOn: "2026-06-01",
          inventoryAccount: "1000",
          originalQuantityMicros: units(10),
          remainingQuantityMicros: units(10),
          remainingCostMinor: 1000,
        },
      ],
      nextCursor: null,
    });
    expect((await get(`${root}/GADGET/layers?company=DEFAULT`)).body.items).toEqual([]);
  });

  it("answers 404 for unknown companies and non-stock products, 400 for bad input", async () => {
    const get = await startApi(await inventoryService());
    expect((await get(`${root}?company=NOPE`)).status).toBe(404);
    expect((await get(`${root}/RENT?company=DEFAULT`)).status).toBe(404);
    expect((await get(`${root}/MISSING/movements?company=DEFAULT`)).status).toBe(404);
    expect((await get(`${root}?company=DEFAULT&asOf=2026-02-30`)).status).toBe(400);
    expect((await get(`${root}?company=DEFAULT&limit=0`)).status).toBe(400);
    expect((await get(`${root}/WIDGET/movements?company=DEFAULT&cursor=7`)).status).toBe(400);
    expect((await get(`${root}/WIDGET/layers?company=DEFAULT&asOf=2026-06-01`)).status).toBe(400);
    expect((await get(`${root}?company=DEFAULT&prefix=bad%20code`)).status).toBe(400);
    expect((await get(`${root}/WIDGET?company=DEFAULT&extra=1`)).status).toBe(400);
  });

  it("answers 405 for writes and 503 without the service", async () => {
    const get = await startApi(await inventoryService());
    const post = await get(root, "POST");
    expect(post.status).toBe(405);
    expect(post.headers.allow).toBe("GET");
    const missing = await startApi();
    expect((await missing(`${root}?company=DEFAULT`)).status).toBe(503);
  });
});
