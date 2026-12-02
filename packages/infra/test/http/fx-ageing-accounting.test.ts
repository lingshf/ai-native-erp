// FX-13a acceptance a2 and a4 (D828): the ageing report's accounting-currency balances over the
// worker executor and HTTP API — per row on each of two pages read under one snapshot, the same
// report-level totals on both, and the old snapshot rejected once a settlement changes the data.
import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { errorSchema, tradeReportSchema, tradeSettlementPreviewSchema } from "@erp/core/contracts";
import { postAgeingFixture } from "../support/fx-ageing-accounting.ts";
import { fxSettlementSteps, seedFxSettlementTemplate } from "../support/fx-settlement-steps.ts";
import { type Call, overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx13a-http", seedFxSettlementTemplate);
const url = "/api/v1/trade/reports/open-items?company=DEFAULT&month=2026-07&limit=2";
const page = async (call: Call, next = "") => {
  const reply = await call("GET", `${url}${next}`);
  expect(reply.status, JSON.stringify(reply.body)).toBe(200);
  return tradeReportSchema.parse(reply.body);
};
const after = (report: { nextCursor: string | null; snapshot: string }) =>
  `&cursor=${report.nextCursor}&snapshot=${report.snapshot}`;

/** Previews and confirms the settlement `command` with its preview's fingerprint and rate. */
async function settle(call: Call, command: unknown) {
  const preview = await call("POST", "/api/v1/trade/settlements/preview", command);
  expect(preview.status, JSON.stringify(preview.body)).toBe(200);
  const { fingerprint, fx } = tradeSettlementPreviewSchema.parse(preview.body);
  const settled = await call("POST", "/api/v1/trade/settlements", {
    command,
    fingerprint,
    rate: { validFrom: fx?.rate.validFrom, version: fx?.rate.version },
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  expect(settled.status, JSON.stringify(settled.body)).toBe(201);
}

describe("FX-13a ageing in the accounting currency over HTTP (D828)", () => {
  it("a4: keeps every amount under one snapshot across pages and drops it on new data", async () => {
    const ids = await postAgeingFixture(env);
    // Each row's expected accounting balance differs, so a row cannot borrow another's.
    const expected = new Map([
      [ids.eurInvoice, 12_000],
      [ids.usdInvoice, 55_200],
      [ids.arAdvance, 18_400],
      [ids.apAdvance, 27_600],
    ]);
    // A later settlement: none may predate the 07-31 revaluation, and any new journal moves the stamp.
    const steps = fxSettlementSteps(env);
    const receipt = await steps.settlementCommand("AR", "C1", "USD", "2026-08-03", [
      [ids.usdInvoice, 10_000],
    ]);
    await overApi(env, async (call) => {
      const first = await page(call);
      const second = await page(call, after(first));
      expect(second.nextCursor).toBeNull();
      for (const report of [first, second]) {
        expect(report.items.length).toBe(2);
        for (const item of report.items)
          expect(item.remainingAccGrossMinor).toBe(expected.get(item.documentId));
      }
      const seen = [...first.items, ...second.items].map((item) => item.documentId);
      expect(new Set(seen)).toEqual(new Set(expected.keys()));
      expect(second.totals).toEqual(first.totals);
      expect(second.accountingTotal).toEqual(first.accountingTotal);
      expect(first.totals.map(({ currency, accGrossMinor }) => [currency, accGrossMinor])).toEqual([
        ["EUR", 12_000],
        ["USD", 101_200],
      ]);
      expect(first.accountingTotal).toEqual({ currency: "EUR", grossMinor: 113_200 });
      await settle(call, receipt);
      const stale = await call("GET", `${url}${after(first)}`);
      expect(stale.status, JSON.stringify(stale.body)).toBe(409);
      expect(errorSchema.parse(stale.body).code).toBe("CONFLICT");
    });
  });
});
