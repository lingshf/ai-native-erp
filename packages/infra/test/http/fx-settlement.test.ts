// FX-06 acceptance 12 (FX-AC-18): a foreign settlement, advance and application previewed and
// confirmed over the production worker executor and HTTP API, every body parsed by its contract, and
// each FX-06 rejection's status and params checked after crossing the worker boundary.
import { randomUUID } from "node:crypto";
import {
  tradeActionPreviewSchema,
  tradeActionReceiptSchema,
  tradeSettlementPreviewSchema,
  tradeSettlementReceiptSchema,
} from "@erp/core/contracts";
import { describe, expect, it } from "vitest";
import { withoutTrigger, withRaw } from "../support/fx-amounts-fixture.ts";
import { fxSettlementSteps, seedFxSettlementTemplate } from "../support/fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "../support/fx-trade-fixture.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";
import { type Call, expectFxError, overApi } from "../support/fx-worker-api.ts";

const env = useInventoryLedger("erp-fx06-http", seedFxSettlementTemplate);
const steps = fxSettlementSteps(env);
const dated = (day: string) => ({ accountingDate: day, documentDate: day, taxDate: day });
const confirmation = () => ({ idempotencyKey: randomUUID(), confirmation: "POST" });
const advance = (currency = "USD") => ({
  company,
  actionId: randomUUID(),
  ...dated("2026-07-03"),
  kind: "advance",
  side: "AR",
  party: "C1",
  currency,
  gross: 50000,
  dimensions: {},
});

/** A 1,000.00 USD sale to C1 on 07-02 at 0.90 and the command receiving 400.00 of it on 08-05. */
async function saleAndReceipt() {
  await steps.rate("2026-07-02", "0.9");
  const line = fxLine("L1", "CONSULT", "1000.00", "EXEMPT");
  const posted = await steps.postFx(fxInvoice("2026-07-02", [line], { side: "AR", party: "C1" }));
  const id = posted.receipt.documentId;
  return {
    id,
    receipt: await steps.settlementCommand("AR", "C1", "USD", "2026-08-05", [[id, 40000]]),
  };
}
const settlementPreview = (call: Call, command: unknown) =>
  call("POST", "/api/v1/trade/settlements/preview", command);
const actionPreview = (call: Call, command: unknown) =>
  call("POST", "/api/v1/trade/actions/preview", command);
/** Confirms an advance with its parsed preview's fingerprint and rate. */
async function confirmAdvance(call: Call, command: unknown) {
  const { fingerprint, fx } = tradeActionPreviewSchema.parse(
    (await actionPreview(call, command)).body,
  );
  const rate = fx && "rate" in fx ? { validFrom: fx.rate.validFrom, version: fx.rate.version } : {};
  return {
    fx,
    reply: () =>
      call("POST", "/api/v1/trade/actions", { command, fingerprint, rate, ...confirmation() }),
  };
}

describe("FX-06 foreign settlements and actions over HTTP", () => {
  it("previews and confirms a settlement, an advance and its application with fx blocks", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const { id, receipt } = await saleAndReceipt();
    await steps.rate("2026-07-03", "0.92");
    await overApi(env, async (call) => {
      const preview = tradeSettlementPreviewSchema.parse(
        (await settlementPreview(call, receipt)).body,
      );
      expect(preview.fx).toMatchObject({ settingsRevision: 1, items: [{ realizedAccMinor: 0 }] });
      const settled = await call("POST", "/api/v1/trade/settlements", {
        command: receipt,
        fingerprint: preview.fingerprint,
        rate: { validFrom: preview.fx?.rate.validFrom, version: preview.fx?.rate.version },
        ...confirmation(),
      });
      expect(settled.status, JSON.stringify(settled.body)).toBe(201);
      expect(tradeSettlementReceiptSchema.parse(settled.body).fx).toEqual(preview.fx);
      const advanced = await confirmAdvance(call, advance());
      expect(advanced.fx).toMatchObject({ grossAccMinor: 46000 });
      const created = await advanced.reply();
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      const advanceId = tradeActionReceiptSchema.parse(created.body).changes[0]?.after.itemId;
      const apply = {
        company,
        actionId: randomUUID(),
        ...dated("2026-08-06"),
        kind: "apply",
        sourceId: advanceId,
        sourceRevision: 1,
        targetId: id,
        targetRevision: 2,
        gross: 50000,
      };
      const applyPreview = await actionPreview(call, apply);
      const { fingerprint, fx } = tradeActionPreviewSchema.parse(applyPreview.body);
      expect(fx).toBeDefined();
      const applied = await call("POST", "/api/v1/trade/actions", {
        command: apply,
        fingerprint,
        ...confirmation(),
      });
      expect(applied.status, JSON.stringify(applied.body)).toBe(201);
      expect(tradeActionReceiptSchema.parse(applied.body).fx).toEqual(fx);
    });
  });

  it("answers FX_POLICY_MISSING with its reason when no settings revision covers the date", async () => {
    const { receipt } = await saleAndReceipt();
    await overApi(env, async (call) =>
      expectFxError(await settlementPreview(call, receipt), 404, { reason: "FX_POLICY_MISSING" }),
    );
  });

  it("answers FX_ITEM_SOURCE_MISSING with the item ids and count", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const { id, receipt } = await saleAndReceipt();
    await withRaw(env.ledger.filename, (db) =>
      withoutTrigger(db, "fx_item_amounts_no_delete", () =>
        db.prepare("DELETE FROM fx_item_amounts WHERE item_id=?").run(id),
      ),
    );
    await overApi(env, async (call) =>
      expectFxError(await settlementPreview(call, receipt), 409, {
        reason: "FX_ITEM_SOURCE_MISSING",
        itemIds: id,
        count: "1",
      }),
    );
  });

  it("answers FX_CASH_CURRENCY with the cash account's currency", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.rate("2026-07-03", "0.92");
    await steps.useCash("REC", "1020");
    await overApi(env, async (call) =>
      expectFxError(await actionPreview(call, advance()), 400, {
        reason: "FX_CASH_CURRENCY",
        currency: "JPY",
      }),
    );
  });

  it("answers FX_RATE_STALE when a new version arrives between advance preview and confirmation", async () => {
    await steps.rate("2026-07-03", "0.92");
    await overApi(env, async (call) => {
      const advanced = await confirmAdvance(call, advance());
      const rate = {
        type: "spot",
        currency: "USD",
        validFrom: "2026-07-03",
        rate: "0.95",
        factor: 1,
      };
      expect((await call("POST", "/api/v1/companies/DEFAULT/fx-rates", rate)).status).toBe(201);
      expectFxError(await advanced.reply(), 409, {
        reason: "FX_RATE_STALE",
        currency: "USD",
        date: "2026-07-03",
      });
    });
  });
});
