import { ma8OpeningNotCompleted } from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { activityRequest } from "../support/costing-posting-activity.ts";
import { countingCostingService } from "../support/costing-gl-check.ts";
import {
  costingLedgerSteps,
  costingRequest,
  processAccounts,
  processRequest,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

// GL-COST-04 AC5: a checkable preview reads the period's balances exactly once, inside its one
// read; a preview with a run, an invalid one and a reversal preview never read them; none of them
// writes. GL-COST-05 (D1087) made job costing checkable: its reads are in
// costing-posting-job-gl-check-reads.test.ts.
const env = useInventoryLedger("erp-glcost04-reads", seedCostingTemplate);
const steps = costingLedgerSteps(env);
let tracking: { stop(): void } | undefined;
afterEach(() => {
  tracking?.stop();
  tracking = undefined;
});

describe("GL-COST-04 balance reads (AC5)", () => {
  it("reads the balances once for a checkable process or activity preview", async () => {
    const { service, seen, reset } = countingCostingService(env);
    for (const request of [processRequest(), activityRequest()]) {
      reset();
      const shown = await service.preview("A", request);
      expect(shown).toHaveProperty("glCheck");
      expect(seen).toEqual({ reads: 1, writes: 0, balances: [["A", "2026-11", "adjusted"]] });
    }
  });

  it("never reads them with a run either way, when invalid, or for a reversal", async () => {
    const posted = [processRequest(), activityRequest(), costingRequest()];
    const runs: string[] = [];
    for (const request of posted) {
      const receipt = await steps.postInProcess("A", request);
      if (receipt.status !== "posted") throw new Error(JSON.stringify(receipt));
      runs.push(receipt.runId);
    }
    const { service, seen, reset } = countingCostingService(env);
    const existing = [
      ...posted,
      processRequest({ method: "weightedAverage" }),
      activityRequest({ accounts: { workInProcess: "1410", pools: ["5101", "5401", "5101"] } }),
    ];
    const invalid = [
      processRequest({ sourceRef: "PC-2026-12", inputs: ma8OpeningNotCompleted.inputs }),
      processRequest({
        sourceRef: "PC-2026-13",
        accounts: { ...processAccounts, conversion: "9999" },
      }),
    ];
    const outcomes = [
      ...existing.map((request, at) => [request, { existing: { sameCommand: at < 3 } }] as const),
      ...invalid.map((request) => [request, { status: "invalid" }] as const),
    ];
    for (const [request, outcome] of outcomes) {
      reset();
      const shown = await service.preview("A", request);
      expect(shown, JSON.stringify(request)).toMatchObject(outcome);
      expect(shown, JSON.stringify(request)).not.toHaveProperty("glCheck");
      expect(seen, JSON.stringify(request)).toEqual({ reads: 1, writes: 0, balances: [] });
    }
    for (const runId of runs) {
      reset();
      const shown = await service.previewReversal("A", runId, { accountingDate: "2026-12-01" });
      expect(shown).not.toHaveProperty("glCheck");
      expect(seen).toEqual({ reads: 1, writes: 0, balances: [] });
    }
  });

  it("writes nothing to the ledger file", async () => {
    tracking = trackSqliteConnections();
    const service = steps.service();
    await service.preview("A", processRequest());
    await expectNoWritesTo(env.ledger.filename, async () => {
      await service.preview("A", processRequest());
      await service.preview("A", activityRequest());
    });
  });
});
