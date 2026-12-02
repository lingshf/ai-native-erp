// INV-17b AC3b, 6b, 12, 13: the stocktake routes over the production HTTP server. Routes run the
// 17a service on the test's ledger with its fixed clock; `wiring` runs the production workers.
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { INVENTORY_COUNT_JOURNAL_TOO_LARGE, TradeInventoryError } from "@erp/core/application";
import { errorSchema } from "@erp/core/contracts";
import {
  inventoryCountLinePageSchema,
  inventoryCountPageSchema,
  inventoryCountPreviewSchema,
  inventoryCountSchema,
} from "@erp/core/contracts/inventory-counts";
import { overApi } from "../support/fx-worker-api.ts";
import {
  approval,
  approveOverHttp,
  COUNT_COMPANY,
  COUNTS_ROUTE,
  countPath,
  counted,
  expectRefusal,
  recordingService,
  routePaths,
  startCountApi,
  submission,
  submitOverHttp,
} from "../support/inventory-count-api.ts";
import {
  countSteps,
  seedInventoryTemplate,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { returnSteps } from "../support/inventory-returns.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const env = useInventoryLedger("erp-inv17b", (file) => seedInventoryTemplate(file, "100"));
const { purchase } = returnSteps(env);
const { service, countRows } = countSteps(env);
/** BOLT 10 and NUT 10 on hand from 2026-06-01; NUT never has a receipt in `onlyBolt`. */
async function stock(onlyBolt = false) {
  const bolt = stockLine("L1", "BOLT", "10", "1.00");
  await purchase(1, "2026-06-01", onlyBolt ? [bolt] : [bolt, stockLine("L2", "NUT", "10", "1.00")]);
}

describe("INV-17b simulated approval", () => {
  it("approve without acknowledgeSimulated is a 400 with no writes; no route posts without approval", async () => {
    await stock();
    const { api, call } = await startCountApi(service());
    expect((await submitOverHttp(call, "count-1", [counted("BOLT", "9")])).status).toBe(201);
    const before = await countRows();
    const { acknowledgeSimulated: _, ...unacknowledged } = approval;
    for (const action of ["approve/preview", "approve"])
      expectRefusal(
        await call("POST", countPath("count-1", action), unacknowledged),
        "acknowledgeSimulated",
      );
    expect(await countRows()).toEqual(before);
    const routes = routePaths(api.server.printRoutes({ commonPrefix: false }));
    const actions = ["lines", "reject", "approve", "approve/preview", "cancel", "cancel/preview"];
    expect(routes.filter((path) => path.startsWith(COUNTS_ROUTE)).sort()).toEqual(
      [COUNTS_ROUTE, countPath(":count"), ...actions.map((a) => countPath(":count", a))].sort(),
    );
  });
});

describe("INV-17b shape", () => {
  const lines = (total: number) =>
    Array.from({ length: total }, (_, index) => counted(`P${index}`, "1"));
  const reject = { company: COUNT_COMPANY, reason: "r" };
  it.each([
    [
      "duplicate product",
      submission("c", [counted("BOLT", "1"), counted("BOLT", "2")]),
      "lines.1.product",
    ],
    ["no lines", submission("c", []), "lines"],
    ["2,001 lines", submission("c", lines(2001)), "lines"],
    ["a 65-character countId", submission("c".repeat(65), lines(1)), "countId"],
    ["a malformed date", { ...submission("c", lines(1)), countDate: "2026-6-3" }, "countDate"],
    [
      "seven quantity decimals",
      submission("c", [counted("BOLT", "1.0000001")]),
      "lines.0.countedQuantity",
    ],
    [
      "a 201-character reason",
      { ...reject, reason: "r".repeat(201) },
      "reason",
      countPath("c", "reject"),
    ],
    ["a 65-character count in the path", reject, "count", countPath("c".repeat(65), "reject")],
  ])(
    "%s is a 400 at its path and the service is not called",
    async (_, body, path, url = COUNTS_ROUTE) => {
      const calls: string[] = [];
      const { call } = await startCountApi(recordingService(calls));
      expectRefusal(await call("POST", url, body), path);
      expect(calls).toEqual([]);
    },
  );

  it("a surplus cost on a non-surplus line reaches 17a: INVALID_INPUT at its path, no writes", async () => {
    await stock();
    const { call } = await startCountApi(service());
    const before = await countRows();
    const refused = await submitOverHttp(call, "count-1", [counted("BOLT", "9", "1")]);
    expectRefusal(refused, "lines.0.surplusCost");
    expect(await countRows()).toEqual(before);
  });

  it("a quantity or cost past 2^53 − 1 scaled units is a 400 with no writes; the largest safe one reads back", async () => {
    const { call } = await startCountApi(service());
    const before = await countRows();
    const unsafe = await submitOverHttp(call, "count-1", [counted("BOLT", "9007199254.740993")]);
    expectRefusal(unsafe, "lines.0.countedQuantity");
    const costly = await submitOverHttp(call, "count-1", [
      counted("NUT", "1", "90071992547409.93"),
    ]);
    expectRefusal(costly, "lines.0.surplusCost");
    expect(await countRows()).toEqual(before);
    const largest = [counted("BOLT", "9007199254.740991")];
    expect((await submitOverHttp(call, "count-2", largest)).status).toBe(201);
    const lines = await call(
      "GET",
      `${countPath("count-2", "lines")}?company=${COUNT_COMPANY}&limit=1`,
    );
    const [line] = inventoryCountLinePageSchema.parse(lines.body).items;
    expect(line?.countedQuantityMicros).toBe(Number.MAX_SAFE_INTEGER);
  });
});

describe("INV-17b endpoints", () => {
  it("submit, detail, lines, list, reject and cancel round-trip through the contract", async () => {
    await stock();
    const { call } = await startCountApi(service());
    const submitted = await submitOverHttp(call, "count-1", [
      counted("BOLT", "9"),
      counted("NUT", "10"),
    ]);
    expect(submitted.status, JSON.stringify(submitted.body)).toBe(201);
    const count = inventoryCountSchema.parse(submitted.body);
    expect(count).toMatchObject({ number: "SC-000001", state: "submitted" });
    await submitOverHttp(call, "count-2", [counted("BOLT", "10")]);
    const reason = { company: COUNT_COMPANY, reason: "recount" };
    const rejected = await call("POST", countPath("count-2", "reject"), reason);
    expect(inventoryCountSchema.parse(rejected.body)).toMatchObject({ state: "rejected" });

    const get = async (path: string, query = "") =>
      (await call("GET", `${path}?company=${COUNT_COMPANY}${query}`)).body;
    expect(inventoryCountSchema.parse(await get(countPath("count-1")))).toEqual(count);
    const lines = async (query: string) =>
      inventoryCountLinePageSchema.parse(await get(countPath("count-1", "lines"), query));
    const products = (page: { items: { product: string }[] }) => page.items.map((l) => l.product);
    expect((await lines("&limit=1")).nextCursor).toBe("1");
    expect(products(await lines("&limit=1&cursor=1"))).toEqual(["NUT"]);
    expect(products(await lines("&limit=50&onlyDifferences=true"))).toEqual(["BOLT"]);
    const list = async (query: string) =>
      inventoryCountPageSchema.parse(await get(COUNTS_ROUTE, query));
    const ids = (page: { items: { countId: string }[] }) => page.items.map((c) => c.countId);
    expect(ids(await list("&limit=50&status=rejected"))).toEqual(["count-2"]);
    const first = await list("&limit=1");
    const rest = await list(`&limit=1&cursor=${first.nextCursor}`);
    expect([...ids(first), ...ids(rest)].sort()).toEqual(["count-1", "count-2"]);

    expect((await approveOverHttp(call, "count-1")).status).toBe(200);
    const cancellation = { company: COUNT_COMPANY, accountingDate: "2026-06-04" };
    const preview = await call("POST", countPath("count-1", "cancel/preview"), cancellation);
    const { fingerprint } = inventoryCountPreviewSchema.parse(preview.body);
    const cancel = { ...cancellation, fingerprint };
    const cancelled = await call("POST", countPath("count-1", "cancel"), cancel);
    expect(inventoryCountSchema.parse(cancelled.body)).toMatchObject({ state: "cancelled" });
    expect((await call("GET", `${countPath("count-9")}?company=${COUNT_COMPANY}`)).status).toBe(
      404,
    );
  });

  it("returns state, product, book, cost and account refusals as params.reason", async () => {
    await stock(true);
    const { call } = await startCountApi(service());
    const previewRefusal = async (countId: string, reason: string) =>
      expectRefusal(
        await call("POST", countPath(countId, "approve/preview"), approval),
        "lines",
        reason,
      );
    const ghost = await submitOverHttp(call, "ghost", [counted("GHOST", "1")]);
    expect(expectRefusal(ghost, "lines.0.product", "INVENTORY_COUNT_PRODUCT_INVALID")).toEqual({
      reason: "INVENTORY_COUNT_PRODUCT_INVALID",
      product: "GHOST",
      productState: "unknown",
    });
    await submitOverHttp(call, "count-1", [counted("NUT", "1")]);
    await previewRefusal("count-1", "INVENTORY_COUNT_COST_MISSING");
    await submitOverHttp(call, "count-2", [counted("BOLT", "9")]);
    await submitOverHttp(call, "count-3", [counted("BOLT", "8")]);
    expect((await approveOverHttp(call, "count-3")).status).toBe(200);
    await previewRefusal("count-2", "INVENTORY_COUNT_BOOK_CHANGED");
    const late = { company: COUNT_COMPANY, reason: "late" };
    const state = await call("POST", countPath("count-3", "reject"), late);
    expect(errorSchema.parse(state.body).params.reason).toBe("INVENTORY_COUNT_STATE");
    const raw = new Database(env.ledger.filename);
    try {
      raw.exec("UPDATE trade_products SET shrinkage_account=NULL, overage_account=NULL");
    } finally {
      raw.close();
    }
    await submitOverHttp(call, "count-4", [counted("BOLT", "1")]);
    await previewRefusal("count-4", "INVENTORY_COUNT_ACCOUNT_MISSING");
  });

  it("returns journal-too-large as params.reason (a real ledger needs 251 products)", async () => {
    const calls: string[] = [];
    const limits = { lines: "502", limit: "500" };
    const tooLarge = new TradeInventoryError(INVENTORY_COUNT_JOURNAL_TOO_LARGE, "lines", limits);
    const { call } = await startCountApi(recordingService(calls, tooLarge));
    const refused = await call("POST", countPath("count-1", "approve/preview"), approval);
    expectRefusal(refused, "lines", INVENTORY_COUNT_JOURNAL_TOO_LARGE);
    expect(calls).toEqual(["previewApprove"]);
  });
});

describe("INV-17b wiring", () => {
  it("the production workers submit, preview and approve a count; journal and event are stored", async () => {
    await stock();
    await overApi(env, async (call) => {
      expect((await submitOverHttp(call, "count-1", [counted("BOLT", "9")])).status).toBe(201);
      const approved = await approveOverHttp(call, "count-1");
      expect(inventoryCountSchema.parse(approved.body)).toMatchObject({ state: "posted" });
    });
    const [event] = (await countRows()).inventory_count_events as { journal_id: string }[];
    expect(event).toMatchObject({ kind: "approved", role: "simulated-approver" });
    const journal = await withReadonly(env.ledger.filename, (raw) =>
      raw.prepare("SELECT id FROM journal_entries WHERE id = ?").get(event.journal_id),
    );
    expect(journal).toEqual({ id: event.journal_id });
  });

  it("D823: the previews carry shortage and surplus line counts and costs, zero-cost lines included", async () => {
    await stock();
    await overApi(env, async (call) => {
      await submitOverHttp(call, "count-1", [counted("BOLT", "8"), counted("NUT", "11", "0")]);
      const summaryOf = async (action: string, body: object) =>
        inventoryCountPreviewSchema.parse(
          (await call("POST", countPath("count-1", action), body)).body,
        ).summary;
      const side = (lines: number, costMinor: number) => ({ lines, costMinor });
      const summary = { shortage: side(1, 200), surplus: side(1, 0) };
      expect(await summaryOf("approve/preview", approval)).toEqual(summary);
      expect((await approveOverHttp(call, "count-1")).status).toBe(200);
      const cancellation = { company: COUNT_COMPANY, accountingDate: "2026-06-04" };
      expect(await summaryOf("cancel/preview", cancellation)).toEqual(summary);
    });
  });

  it("the production workers keep the count rejection params (products, total, account, state)", async () => {
    await stock();
    const raw = new Database(env.ledger.filename);
    try {
      raw.exec("UPDATE trade_products SET shrinkage_account=NULL WHERE code='BOLT'");
    } finally {
      raw.close();
    }
    await overApi(env, async (call) => {
      await submitOverHttp(call, "count-1", [counted("BOLT", "9")]);
      const preview = await call("POST", countPath("count-1", "approve/preview"), approval);
      expect(expectRefusal(preview, "lines", "INVENTORY_COUNT_ACCOUNT_MISSING")).toEqual({
        reason: "INVENTORY_COUNT_ACCOUNT_MISSING",
        products: "BOLT",
        total: "1",
        account: "shrinkage",
      });
      await submitOverHttp(call, "count-2", [counted("NUT", "10")]);
      expect((await approveOverHttp(call, "count-2")).status).toBe(200);
      const late = await call("POST", countPath("count-2", "reject"), {
        company: COUNT_COMPANY,
        reason: "late",
      });
      expect(expectRefusal(late, "countId", "INVENTORY_COUNT_STATE")).toEqual({
        reason: "INVENTORY_COUNT_STATE",
        state: "posted",
        action: "reject",
      });
    });
  });
});
