// GL-COST-02 (D1057) AC7: MA-8 as it is, weighted average, posted to four general accounts reaches
// the general ledger exactly as the run's line snapshot says, keeps the trial balance balanced, and
// nets to zero on all four accounts once reversed. Amounts are §9 case 1's hand constants.
import type {
  CostingPostingReceipt,
  CostingPostingRunDetail,
} from "@erp/core/contracts/costing-posting";
import { describe, expect, it } from "vitest";
import {
  costingHttp,
  processAccounts,
  processRequest,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { postManualJournal } from "../support/costing-gl-check.ts";
import { overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";
import { journalLines, netByAccount, trial } from "../support/costing-posting-scenario.ts";
import { minor } from "../support/textbook-http.ts";

const env = useInventoryLedger("erp-glcost02-scenario", seedCostingTemplate);

describe("MA-8 process costing posted to the general ledger (AC7)", () => {
  it("matches the snapshot to the journal, balances the trial and nets to zero after reversal", async () => {
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const created = await http.post(processRequest({ method: "weightedAverage" }));
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      const { runId, journalId } = created.body as CostingPostingReceipt;
      const detail = async () =>
        (await call("GET", `${http.url}/${runId}`)).body as CostingPostingRunDetail;
      const before = await detail();
      const snapshot = before.lines.map((line) => ({
        account: line.account,
        debit: minor(line.debit, 2),
        credit: minor(line.credit, 2),
        dimensions: line.dimensions,
      }));
      const posted = await journalLines(call, journalId);
      expect(
        posted.map(({ account, debit, credit, dimensions }) => ({
          account,
          debit,
          credit,
          dimensions,
        })),
      ).toEqual(snapshot);
      expect(netByAccount(snapshot)).toEqual({
        [processAccounts.finishedGoods]: 4_410_000,
        [processAccounts.workInProcess]: 490_000,
        [processAccounts.rawMaterials]: -2_600_000,
        [processAccounts.conversion]: -2_300_000,
      });
      const november = await trial(call, "2026-11");
      expect(november.trial.debit).toBe(november.trial.credit);
      expect(november.trial.debit).toBe(4_900_000);

      const reversed = await http.reverse(runId, "2026-12-01");
      expect(reversed.status, JSON.stringify(reversed.body)).toBe(201);
      const reversal = await journalLines(call, (reversed.body as CostingPostingReceipt).journalId);
      const both = netByAccount([...posted, ...reversal]);
      expect(Object.values(both)).toEqual(Object.values(processAccounts).map(() => 0));
      const december = await trial(call, "2026-12");
      expect(december.trial.debit).toBe(december.trial.credit);
      const codes = new Set<string>(Object.values(processAccounts));
      const balances = december.trial.rows.filter((row) => codes.has(row.code));
      expect(balances.map((row) => row.normalBalance)).toEqual([...codes].map(() => 0));
      const after = await detail();
      expect(after.lines).toEqual(before.lines);
      expect(after.reversalJournalId).toBe((reversed.body as CostingPostingReceipt).journalId);
    });
  });
});

describe("MA-8 general ledger check after posting (GL-COST-04 AC4)", () => {
  it("leaves work in process at the after-posting ledger amount the preview showed", async () => {
    await postManualJournal(env, "A", "2026-10-31", {
      debit: "1410",
      credit: "1403",
      amount: "5480.00",
    });
    await postManualJournal(env, "A", "2026-11-15", {
      debit: "1403",
      credit: "1410",
      amount: "300.00",
    });
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const shown = await http.preview(processRequest());
      const ledger = "glCheck" in shown ? shown.glCheck?.afterPosting.ledger : undefined;
      expect(ledger).toBe("10500.00");
      expect((await http.post(processRequest())).status).toBe(201);
      const november = await trial(call, "2026-11", "adjusted");
      const wip = november.trial.rows.find((row) => row.code === processAccounts.workInProcess);
      expect(wip?.normalBalance).toBe(minor(ledger ?? "", 2));
    });
  });
});
