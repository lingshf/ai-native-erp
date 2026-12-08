// GL-COST-03 (D1060) AC7: MA-7 as it is, its three activities sharing one manufacturing overhead
// pool, reaches the general ledger exactly as the run's line snapshot says, keeps the trial balance
// balanced, and nets to zero on both accounts once reversed. Amounts are §9 case 1's hand constants.
import type {
  CostingPostingReceipt,
  CostingPostingRunDetail,
} from "@erp/core/contracts/costing-posting";
import { describe, expect, it } from "vitest";
import { activityRequest } from "../support/costing-posting-activity.ts";
import { costingHttp, seedCostingTemplate } from "../support/costing-posting-ledger.ts";
import { journalLines, netByAccount, trial } from "../support/costing-posting-scenario.ts";
import { overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";
import { minor } from "../support/textbook-http.ts";

const env = useInventoryLedger("erp-glcost03-scenario", seedCostingTemplate);
const codes = ["1410", "5101"];

describe("MA-7 activity costing posted to the general ledger (AC7)", () => {
  it("matches the snapshot to the journal, balances the trial and nets to zero after reversal", async () => {
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const created = await http.post(activityRequest());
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
      expect(snapshot.map(({ debit, credit }) => debit - credit)).toEqual([
        10_000_000, -3_000_000, -2_000_000, -5_000_000,
      ]);
      const posted = await journalLines(call, journalId);
      expect(
        posted.map(({ account, debit, credit, dimensions }) => ({
          account,
          debit,
          credit,
          dimensions,
        })),
      ).toEqual(snapshot);
      expect(netByAccount(snapshot)).toEqual({ "1410": 10_000_000, "5101": -10_000_000 });
      const november = await trial(call, "2026-11");
      expect(november.trial.debit).toBe(november.trial.credit);
      expect(november.trial.debit).toBe(10_000_000);

      const reversed = await http.reverse(runId, "2026-12-01");
      expect(reversed.status, JSON.stringify(reversed.body)).toBe(201);
      const reversal = await journalLines(call, (reversed.body as CostingPostingReceipt).journalId);
      expect(netByAccount([...posted, ...reversal])).toEqual({ "1410": 0, "5101": 0 });
      const december = await trial(call, "2026-12");
      expect(december.trial.debit).toBe(december.trial.credit);
      const balances = december.trial.rows.filter((row) => codes.includes(row.code));
      expect(balances.map((row) => row.normalBalance)).toEqual([0, 0]);
      const after = await detail();
      expect(after.lines).toEqual(before.lines);
      expect(after.reversalJournalId).toBe((reversed.body as CostingPostingReceipt).journalId);
    });
  });
});
