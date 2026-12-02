// FX-05 acceptance 12 (FX-AC-18): foreign invoice preview and confirmation, each FX-05 rejection
// and the D778 ageing report over the production worker executor and HTTP API, every body parsed
// by its contract and every error's params checked after crossing the worker boundary.
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import {
  errorSchema,
  openItemPageSchema,
  tradeInvoicePreviewSchema,
  tradeInvoiceReceiptSchema,
  tradeReportSchema,
} from "@erp/core/contracts";
import { openApiDocument } from "@erp/core/contracts/openapi";
import type { TradeInvoiceCommand } from "@erp/core/domain";
import { createApi } from "../../src/http/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { SqliteExecutor } from "../../src/workers/executor.ts";
import { withRaw } from "../support/fx-amounts-fixture.ts";
import { addRawCurrencies } from "../support/fx-raw-currencies.ts";
import { fxInvoice, fxLine, fxSteps, seedFxTradeTemplate } from "../support/fx-trade-fixture.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx05-http", seedFxTradeTemplate);
const { ledger } = env;
const { postFx } = fxSteps(env);
type Call = (method: "GET" | "POST", url: string, body?: unknown) => Promise<Reply>;
interface Reply {
  readonly status: number;
  readonly body: unknown;
}

/** Runs `requests` against the worker executor and HTTP API that own the test's ledger file. */
async function overApi(requests: (call: Call) => Promise<void>) {
  await env.store.close();
  const executor = await SqliteExecutor.create({ filename: ledger.filename, readers: 2 });
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
    ...executor.services(),
    logError: () => undefined,
  });
  try {
    const host = new URL(await api.listen()).host;
    await requests(async (method, url, body) => {
      const reply = await api.app.inject({
        method,
        url,
        headers: body === undefined ? { host } : { host, "content-type": "application/json" },
        ...(body === undefined ? {} : { payload: JSON.stringify(body) }),
      });
      return { status: reply.statusCode, body: reply.json() as unknown };
    });
  } finally {
    await api.close();
    await executor.close();
    env.store = createMasterDataStore({ filename: ledger.filename });
  }
}

const usdInvoice = (day: string, changes: Partial<TradeInvoiceCommand> = {}) =>
  fxInvoice(day, [fxLine("L1", "RENT", "1000.00", "V20")], changes);
const previewOf = (call: Call, command: TradeInvoiceCommand) =>
  call("POST", "/api/v1/trade/invoices/preview", command);
/** Confirms `command` with the `fx.rate` of its parsed preview body, plus `extra` fields. */
const confirmOf = (call: Call, command: TradeInvoiceCommand, preview: Reply, extra = {}) => {
  const { fingerprint, fx } = tradeInvoicePreviewSchema.parse(preview.body);
  return call("POST", "/api/v1/trade/invoices", {
    command,
    fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
    ...(fx && { rate: { validFrom: fx.rate.validFrom, version: fx.rate.version } }),
    ...extra,
  });
};
const ageing = (call: Call) =>
  call("GET", "/api/v1/trade/reports/open-items?company=DEFAULT&limit=50");
/** Asserts `reply` is the shared error body with `status` and exactly these FX params. */
function expectFxError(reply: Reply, status: number, params: Record<string, string>) {
  expect(reply.status, JSON.stringify(reply.body)).toBe(status);
  expect(errorSchema.parse(reply.body).params).toEqual(params);
}

describe("FX-05 foreign invoices over HTTP", () => {
  it("previews and confirms a USD invoice with a contract-valid fx block", async () => {
    await overApi(async (call) => {
      const command = usdInvoice("2026-07-03");
      const preview = await previewOf(call, command);
      expect(preview.status).toBe(200);
      expect(tradeInvoicePreviewSchema.parse(preview.body).fx?.grossAccMinor).toBe(109_482);
      const confirmed = await confirmOf(call, command, preview);
      expect(confirmed.status, JSON.stringify(confirmed.body)).toBe(201);
      expect(tradeInvoiceReceiptSchema.parse(confirmed.body).fx?.rate).toMatchObject({
        currency: "USD",
        validFrom: "2026-07-01",
        version: 1,
      });
      const report = tradeReportSchema.parse((await ageing(call)).body);
      expect(report.totals.map((group) => group.currency)).toEqual(["EUR", "USD"]);
    });
  });

  it("rejects a confirmation carrying the whole fx block with 400", async () => {
    await overApi(async (call) => {
      const command = usdInvoice("2026-07-03");
      const preview = await previewOf(call, command);
      const { fx } = tradeInvoicePreviewSchema.parse(preview.body);
      const reply = await confirmOf(call, command, preview, { fx });
      expect(reply.status).toBe(400);
      expect(errorSchema.parse(reply.body).code).toBe("INVALID_REQUEST");
    });
  });

  it("answers FX_CURRENCY_UNKNOWN, FX_RATE_MISSING and FX_AMOUNT_ZERO with their params", async () => {
    await overApi(async (call) => {
      expectFxError(await previewOf(call, usdInvoice("2026-07-03", { currency: "CHF" })), 400, {
        reason: "FX_CURRENCY_UNKNOWN",
        currency: "CHF",
      });
      expectFxError(await previewOf(call, usdInvoice("2026-06-30")), 404, {
        reason: "FX_RATE_MISSING",
        currency: "USD",
        date: "2026-06-30",
      });
      const tiny = fxInvoice("2026-09-01", [fxLine("L1", "CONSULT", "0.01", "EXEMPT")], {
        side: "AR",
        party: "C1",
      });
      expectFxError(await previewOf(call, tiny), 400, {
        reason: "FX_AMOUNT_ZERO",
        currency: "USD",
      });
    });
  });

  it("answers FX_RATE_STALE when a new version arrives between preview and confirmation", async () => {
    await overApi(async (call) => {
      const command = usdInvoice("2026-07-03");
      const preview = await previewOf(call, command);
      const rate = {
        type: "spot",
        currency: "USD",
        validFrom: "2026-07-01",
        rate: "0.92",
        factor: 1,
      };
      expect((await call("POST", "/api/v1/companies/DEFAULT/fx-rates", rate)).status).toBe(201);
      expectFxError(await confirmOf(call, command, preview), 409, {
        reason: "FX_RATE_STALE",
        currency: "USD",
        date: "2026-07-03",
      });
    });
  });

  it("filters GET /trade/open-items by currency across cursor pages (FX-08b b6)", async () => {
    const usd = [
      await postFx(usdInvoice("2026-07-01")),
      await postFx(usdInvoice("2026-07-02")),
      await postFx(usdInvoice("2026-07-03")),
    ].map((posted) => posted.receipt.documentId);
    const eur = (await postFx(usdInvoice("2026-07-02", { currency: "EUR" }))).receipt.documentId;
    const root = "/api/v1/trade/open-items?company=DEFAULT";
    await overApi(async (call) => {
      const ids = new Set<string>();
      let cursor: string | null = "";
      while (cursor !== null) {
        const tail: string = cursor ? `&cursor=${encodeURIComponent(cursor)}` : "";
        const reply = await call("GET", `${root}&currency=USD&limit=2${tail}`);
        expect(reply.status, JSON.stringify(reply.body)).toBe(200);
        const page = openItemPageSchema.parse(reply.body);
        for (const item of page.items) {
          expect(item.currency).toBe("USD");
          expect(ids.has(item.itemId)).toBe(false);
          ids.add(item.itemId);
        }
        cursor = page.nextCursor;
      }
      expect([...ids].sort()).toEqual([...usd].sort());
      const all = openItemPageSchema.parse((await call("GET", root)).body).items;
      expect(all.map((item) => item.itemId).sort()).toEqual([...usd, eur].sort());
      for (const bad of ["usd", "US", "USDX"]) {
        const reply = await call("GET", `${root}&currency=${bad}`);
        expect(reply.status).toBe(400);
        // The domain INVALID_INPUT answers as the shared 400 body.
        expect(errorSchema.parse(reply.body)).toMatchObject({
          code: "INVALID_REQUEST",
          fieldErrors: [{ messageKey: "api.error.tradeDocument.shape" }],
        });
      }
    });
    const path = openApiDocument.paths["/api/v1/trade/open-items"];
    expect(JSON.stringify(path.get.parameters)).toContain('"name":"currency"');
  });

  it("answers FX_REPORT_CURRENCY_LIMIT for 1,000 foreign groups", async () => {
    // The raw items are cloned from an open EUR purchase.
    await postFx(usdInvoice("2026-07-01", { currency: "EUR" }));
    await withRaw(ledger.filename, (db) => addRawCurrencies(db, 1_000));
    await overApi(async (call) => {
      expectFxError(await ageing(call), 409, {
        reason: "FX_REPORT_CURRENCY_LIMIT",
        count: "1000",
      });
    });
  });
});
