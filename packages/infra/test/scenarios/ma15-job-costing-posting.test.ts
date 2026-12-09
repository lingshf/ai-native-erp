// GL-COST-01 (D1049) AC3: MA-15 posted to six general accounts reaches the general ledger exactly
// as the run's line snapshot says, keeps the trial balance balanced, and nets to zero once reversed.
import type {
  CostingPostingReceipt,
  CostingPostingRunDetail,
} from "@erp/core/contracts/costing-posting";
import { describe, expect, it } from "vitest";
import {
  costingAccounts,
  costingHttp,
  costingRequest,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { postManualJournal } from "../support/costing-gl-check.ts";
import { glCost05Request, seedGlCost05Month } from "../support/costing-job-gl-check.ts";
import { overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";
import { journalLines, netByAccount, trial } from "../support/costing-posting-scenario.ts";
import { minor } from "../support/textbook-http.ts";

const env = useInventoryLedger("erp-glcost01-scenario", seedCostingTemplate);

describe("MA-15 job costing posted to the general ledger (AC3)", () => {
  it("matches the snapshot to the journal, balances the trial and nets to zero after reversal", async () => {
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const created = await http.post(costingRequest());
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
        [costingAccounts.workInProcess]: 4_200_000,
        [costingAccounts.finishedGoods]: 4_050_000,
        [costingAccounts.costOfGoodsSold]: 10_200_000,
        [costingAccounts.rawMaterials]: -8_000_000,
        [costingAccounts.labour]: -4_100_000,
        [costingAccounts.overhead]: -6_350_000,
      });
      const november = await trial(call, "2026-11");
      expect(november.trial.debit).toBe(november.trial.credit);
      expect(november.trial.debit).toBe(18_450_000);

      const reversed = await http.reverse(runId, "2026-12-01");
      expect(reversed.status, JSON.stringify(reversed.body)).toBe(201);
      const reversal = await journalLines(call, (reversed.body as CostingPostingReceipt).journalId);
      const both = netByAccount([...posted, ...reversal]);
      expect(Object.values(both)).toEqual(Object.values(costingAccounts).map(() => 0));
      const december = await trial(call, "2026-12");
      expect(december.trial.debit).toBe(december.trial.credit);
      const codes = new Set<string>(Object.values(costingAccounts));
      const balances = december.trial.rows.filter((row) => codes.has(row.code));
      expect(balances.map((row) => row.normalBalance)).toEqual([...codes].map(() => 0));
      const after = await detail();
      expect(after.lines).toEqual(before.lines);
      expect(after.reversalJournalId).toBe((reversed.body as CostingPostingReceipt).journalId);
    });
  });
});

// GL-COST-05 (D1087) AC5: §3's sample with last month's work in process and overhead that differs;
// after posting, the ledger holds what the preview's check said it would.
describe("MA-15 general ledger check after posting (GL-COST-05 AC5)", () => {
  it("leaves work in process and each transfer account at the amounts the preview showed", async () => {
    await seedGlCost05Month(env, "A", "lastMonthWip");
    await postManualJournal(env, "A", "2026-11-06", {
      debit: "5101",
      credit: "1420",
      amount: "50.00",
    });
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const shown = await http.preview(glCost05Request());
      const check = "glCheck" in shown ? shown.glCheck : undefined;
      expect(check?.workInProcess.afterPosting.ledger).toBe("1500.00");
      expect(check?.transfers.map((row) => row.remaining)).toEqual(["900.00", "0.00", "50.00"]);
      expect((await http.post(glCost05Request())).status).toBe(201);
      const november = await trial(call, "2026-11", "adjusted");
      const balance = (code: string) =>
        november.trial.rows.find((row) => row.code === code)?.normalBalance;
      expect(balance(costingAccounts.workInProcess)).toBe(
        minor(check?.workInProcess.afterPosting.ledger ?? "", 2),
      );
      // remaining is signed debit positive; the labour account is a liability, credit normal.
      const creditNormal = new Set<string>([costingAccounts.labour]);
      expect(check?.transfers.map((row) => balance(row.account))).toEqual(
        check?.transfers.map((row) =>
          creditNormal.has(row.account) ? 0 - minor(row.remaining, 2) : minor(row.remaining, 2),
        ),
      );
    });
  });
});
