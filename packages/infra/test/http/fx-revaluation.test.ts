// FX-07 acceptance 12 and 12b (FX-AC-18): the six revaluation endpoints over the production worker
// executor and HTTP API (services built by workers/entry.ts, bound by the executor, routes
// registered by http/index.ts), every body parsed by its contract, and each new rejection's status
// and params checked after crossing the worker boundary.
import { randomUUID } from "node:crypto";
import {
  fxRevaluationCancelPreviewSchema,
  fxRevaluationCancelReceiptSchema,
  fxRevaluationLinePageSchema,
  fxRevaluationPreviewSchema,
  fxRevaluationReceiptSchema,
  fxRevaluationRunPageSchema,
  tradeSettlementPreviewSchema,
} from "@erp/core/contracts";
import { describe, expect, it } from "vitest";
import { fxRevaluationSteps } from "../support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "../support/fx-settlement-steps.ts";
import { company } from "../support/fx-trade-fixture.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";
import { type Call, expectFxError, overApi } from "../support/fx-worker-api.ts";

const env = useInventoryLedger("erp-fx07-http", seedFxSettlementTemplate);
const steps = fxRevaluationSteps(env);
const july = "2026-07-31";
const base = `/api/v1/companies/${company}/fx-revaluations`;

/** A USD receivable on 07-02 at 0.90 under settings version 1, and a 07-31 closing rate of 0.92. */
async function openReceivable() {
  await steps.saveSettings(1, "2026-07-01");
  const id = await steps.receivable("2026-07-02", "0.9");
  await steps.closing(july, "0.92");
  return id;
}
async function confirmed(call: Call, scope: string, revaluationDate: string) {
  const shown = await call("POST", `${base}/preview`, { scope, revaluationDate });
  expect(shown.status, JSON.stringify(shown.body)).toBe(200);
  const { fingerprint } = fxRevaluationPreviewSchema.parse(shown.body);
  return call("POST", base, { scope, revaluationDate, fingerprint });
}

/** Previews and confirms a trade settlement over HTTP, expecting 201. */
async function settled(call: Call, command: unknown) {
  const shown = await call("POST", "/api/v1/trade/settlements/preview", command);
  const { fingerprint, fx } = tradeSettlementPreviewSchema.parse(shown.body);
  const reply = await call("POST", "/api/v1/trade/settlements", {
    command,
    fingerprint,
    rate: { validFrom: fx?.rate.validFrom, version: fx?.rate.version },
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  expect(reply.status, JSON.stringify(reply.body)).toBe(201);
}

describe("FX-07 revaluation over HTTP (acceptance 12, 12b)", () => {
  it("previews, confirms, lists, pages and cancels an items run", async () => {
    const id = await openReceivable();
    await overApi(env, async (call) => {
      const created = await confirmed(call, "items", july);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      const { runId, journalIds } = fxRevaluationReceiptSchema.parse(created.body);
      expect(journalIds).toHaveLength(1);
      const runs = await call("GET", `${base}?scope=items&limit=1`);
      expect(fxRevaluationRunPageSchema.parse(runs.body).items).toMatchObject([{ runId }]);
      const lines = await call("GET", `${base}/${runId}/lines?limit=500`);
      expect(fxRevaluationLinePageSchema.parse(lines.body).items).toMatchObject([
        { objectId: id, deltaAccMinor: 2000 },
      ]);
      const cancel = { accountingDate: "2026-08-01" };
      const shown = await call("POST", `${base}/${runId}/cancel/preview`, cancel);
      const { fingerprint } = fxRevaluationCancelPreviewSchema.parse(shown.body);
      const cancelled = await call("POST", `${base}/${runId}/cancel`, { ...cancel, fingerprint });
      expect(cancelled.status, JSON.stringify(cancelled.body)).toBe(201);
      expect(fxRevaluationCancelReceiptSchema.parse(cancelled.body).journalIds).toHaveLength(1);
      const empty = await confirmed(call, "gl", july);
      expect(empty.status).toBe(200);
      expect(fxRevaluationReceiptSchema.parse(empty.body).runId).toBeNull();
    });
  });

  it("answers each new rejection with its params, in the shared FX error shape", async () => {
    const id = await openReceivable();
    const { receipt } = await steps.revalue("items", july);
    const runId = receipt.runId as string;
    const early = await steps.settlementCommand("AR", "C1", "USD", july, [[id, 40000]]);
    await steps.rate("2026-08-05", "0.93");
    const late = await steps.settlementCommand("AR", "C1", "USD", "2026-08-05", [[id, 10000]]);
    await overApi(env, async (call) => {
      const preview = (revaluationDate: string) =>
        call("POST", `${base}/preview`, { scope: "items", revaluationDate });
      expectFxError(await preview(july), 409, {
        reason: "FX_REVALUATION_DUPLICATE",
        revaluationDate: july,
      });
      expectFxError(await preview("2026-07-30"), 409, {
        reason: "FX_REVALUATION_NOT_LATEST",
        revaluationDate: "2026-07-30",
        count: "0",
        objects: "",
      });
      expectFxError(await call("POST", "/api/v1/trade/settlements/preview", early), 409, {
        reason: "FX_SETTLEMENT_BEFORE_REVALUATION",
        date: july,
        count: "1",
        objects: id,
      });
      await settled(call, late);
      const cancel = { accountingDate: "2026-08-06" };
      expectFxError(await call("POST", `${base}/${runId}/cancel/preview`, cancel), 409, {
        reason: "FX_REVALUATION_IN_USE",
        runId,
        count: "1",
        objects: id,
      });
    });
  });
  it("refuses page limits above 100 runs and 500 lines and an unknown run", async () => {
    await overApi(env, async (call) => {
      for (const url of [`${base}?limit=101`, `${base}?limit=0`, `${base}/r1/lines?limit=501`]) {
        expect((await call("GET", url)).status, url).toBe(400);
      }
      expect((await call("GET", `${base}?limit=100`)).status).toBe(200);
      expect((await call("GET", `${base}/missing/lines`)).status).toBe(404);
    });
  });
});
