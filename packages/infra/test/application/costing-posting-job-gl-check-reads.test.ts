import { afterEach, describe, expect, it } from "vitest";
import { countingCostingService } from "../support/costing-gl-check.ts";
import { glCost05Inputs, glCost05Request } from "../support/costing-job-gl-check.ts";
import {
  costingAccounts,
  costingLedgerSteps,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

// GL-COST-05 (D1087) AC1 case 6, AC2: a job costing preview without a run reads the period's
// adjusted balances exactly once, inside its one read; a duplicate account (case 6), the same
// command already posted (case 7) and another command posted (case 7b) never read them. None writes.
const env = useInventoryLedger("erp-glcost05-reads", seedCostingTemplate);
const steps = costingLedgerSteps(env);
let tracking: { stop(): void } | undefined;
afterEach(() => {
  tracking?.stop();
  tracking = undefined;
});

describe("GL-COST-05 balance reads (AC2)", () => {
  it("reads the balances once for a job costing preview without a run", async () => {
    const { service, seen } = countingCostingService(env);
    const shown = await service.preview("A", glCost05Request());
    expect(shown).toHaveProperty("glCheck");
    expect(seen).toEqual({ reads: 1, writes: 0, balances: [["A", "2026-11", "adjusted"]] });
  });

  it("case 6: refuses a shared labour and overhead account without reading them", async () => {
    const { service, seen } = countingCostingService(env);
    const accounts = { ...costingAccounts, labour: "5101", overhead: "5101" };
    const shown = await service.preview("A", glCost05Request({ accounts }));
    expect(shown).toMatchObject({ status: "invalid" });
    const issues = "issues" in shown ? shown.issues : [];
    expect(issues).toContainEqual({ path: "accounts.overhead", code: "account_duplicate" });
    expect(shown).not.toHaveProperty("glCheck");
    expect(seen).toEqual({ reads: 1, writes: 0, balances: [] });
  });

  it("cases 7 and 7b: never reads them once a run exists, same command or not", async () => {
    const receipt = await steps.postInProcess("A", glCost05Request());
    expect(receipt).toMatchObject({ status: "posted" });
    const other = glCost05Request({ inputs: { ...glCost05Inputs, actualOverhead: "1200.00" } });
    const { service, seen, reset } = countingCostingService(env);
    for (const [request, sameCommand] of [
      [glCost05Request(), true],
      [other, false],
    ] as const) {
      reset();
      const shown = await service.preview("A", request);
      expect(shown).toMatchObject({ status: "ok", existing: { sameCommand } });
      expect(shown).not.toHaveProperty("glCheck");
      expect(seen).toEqual({ reads: 1, writes: 0, balances: [] });
    }
  });

  it("writes nothing to the ledger file", async () => {
    tracking = trackSqliteConnections();
    const service = steps.service();
    await service.preview("A", glCost05Request());
    await expectNoWritesTo(env.ledger.filename, async () => {
      await service.preview("A", glCost05Request());
    });
  });
});
