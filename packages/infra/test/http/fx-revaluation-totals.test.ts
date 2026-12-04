// FX-13b (D828) acceptance b1–b4 over the production worker executor and HTTP API: the run list's
// object count and posted gain and loss (a cancel run's are its target's, negated), and the
// preview's pages of 100 objects bound to one fingerprint.
import {
  errorSchema,
  fxRevaluationLinePageSchema,
  fxRevaluationPreviewSchema,
} from "@erp/core/contracts";
import { fxRevaluationReceiptSchema, fxRevaluationRunPageSchema } from "@erp/core/contracts";
import { describe, expect, it } from "vitest";
import { withRaw } from "../support/fx-amounts-fixture.ts";
import { cloneIds, cloneItem } from "../support/fx-item-clones.ts";
import { fxRevaluationSteps } from "../support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "../support/fx-settlement-steps.ts";
import { company } from "../support/fx-trade-fixture.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";
import { type Call, overApi } from "../support/fx-worker-api.ts";

const env = useInventoryLedger("erp-fx13b-http", seedFxSettlementTemplate);
const steps = fxRevaluationSteps(env);
const july = "2026-07-31";
const august = "2026-08-31";
const base = `/api/v1/companies/${company}/fx-revaluations`;
const items = { scope: "items", revaluationDate: july };

/** A USD 1,000.00 receivable booked on 07-02 at 0.90 under settings version 1. */
async function openReceivable() {
  await steps.saveSettings(1, "2026-07-01");
  return steps.receivable("2026-07-02", "0.9");
}

const preview = async (call: Call, body: object) => {
  const reply = await call("POST", `${base}/preview`, body);
  expect(reply.status, JSON.stringify(reply.body)).toBe(200);
  return fxRevaluationPreviewSchema.parse(reply.body);
};

const totalsOf = async (call: Call) => {
  const reply = await call("GET", `${base}?limit=100`);
  return fxRevaluationRunPageSchema
    .parse(reply.body)
    .items.map(({ cancels, objectCount, gainMinor, lossMinor }) => ({
      cancels: cancels !== null,
      objectCount,
      gainMinor,
      lossMinor,
    }));
};

describe("FX-13b run list totals over HTTP (b1, b2)", () => {
  it("lists each run's objects and posted gain and loss, a cancel's negated", async () => {
    await openReceivable();
    await steps.closing(july, "0.92");
    const gain = await steps.revalue("items", july);
    await steps.cancelRun(gain.receipt.runId as string, "2026-08-01");
    await steps.closing(august, "0.899");
    const loss = await steps.revalue("items", august);
    expect(loss.preview.summary).toMatchObject({ gainMinor: 0, lossMinor: 100 });
    await steps.cancelRun(loss.receipt.runId as string, "2026-09-01");
    await overApi(env, async (call) => {
      expect(await totalsOf(call)).toEqual([
        { cancels: true, objectCount: 1, gainMinor: 0, lossMinor: -100 },
        { cancels: false, objectCount: 1, gainMinor: 0, lossMinor: 100 },
        { cancels: true, objectCount: 1, gainMinor: -2000, lossMinor: 0 },
        { cancels: false, objectCount: 1, gainMinor: 2000, lossMinor: 0 },
      ]);
    });
  });
});

describe("FX-13b preview pages over HTTP (b3, b4)", () => {
  /** 250 USD receivables: one posted, 249 cloned from it in SQL. */
  async function wideLedger() {
    await steps.departments(["D000"]);
    const source = await openReceivable();
    await withRaw(env.ledger.filename, (db) =>
      cloneItem(
        db,
        source,
        cloneIds(249, () => "D000"),
      ),
    );
    await steps.closing(july, "0.92");
  }

  it("pages 100, 100 and 50 ascending objects in the order the confirmed run lists", async () => {
    await wideLedger();
    await overApi(env, async (call) => {
      const first = await preview(call, items);
      const pages = [first];
      while (pages.at(-1)?.nextCursor) {
        const cursor = pages.at(-1)?.nextCursor;
        pages.push(await preview(call, { ...items, cursor, fingerprint: first.fingerprint }));
      }
      expect(pages.map((page) => page.objects.length)).toEqual([100, 100, 50]);
      for (const page of pages)
        expect(page).toMatchObject({
          objectCount: 250,
          fingerprint: first.fingerprint,
          summary: first.summary,
        });
      const ids = pages.flatMap((page) => page.objects.map((object) => object.objectId));
      expect(ids).toEqual([...new Set(ids)].sort());
      const created = await call("POST", base, { ...items, fingerprint: first.fingerprint });
      const { runId } = fxRevaluationReceiptSchema.parse(created.body);
      const lines = await call("GET", `${base}/${runId}/lines?limit=500`);
      const listed = fxRevaluationLinePageSchema.parse(lines.body).items;
      expect(listed.map((line) => line.objectId)).toEqual(ids);
    });
  });

  it("refuses a later page once a new rate version changes the plan, and a bare cursor", async () => {
    await wideLedger();
    await overApi(env, async (call) => {
      const first = await preview(call, items);
      const cursor = first.nextCursor;
      const bare = await call("POST", `${base}/preview`, { ...items, cursor });
      expect(bare.status).toBe(400);
      expect(errorSchema.parse(bare.body).fieldErrors).toMatchObject([{ path: "fingerprint" }]);
      const rate = { type: "closing", currency: "USD", validFrom: july, rate: "0.93", factor: 1 };
      const added = await call("POST", `/api/v1/companies/${company}/fx-rates`, rate);
      expect(added.status, JSON.stringify(added.body)).toBe(201);
      const stale = await call("POST", `${base}/preview`, {
        ...items,
        cursor,
        fingerprint: first.fingerprint,
      });
      expect(stale.status, JSON.stringify(stale.body)).toBe(409);
      expect(errorSchema.parse(stale.body).params).toMatchObject({ reason: "FX_RATE_STALE" });
    });
  });
});
