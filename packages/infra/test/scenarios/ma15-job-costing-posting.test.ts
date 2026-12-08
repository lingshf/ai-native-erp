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
import { overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";
import { minor } from "../support/textbook-http.ts";

const env = useInventoryLedger("erp-glcost01-scenario", seedCostingTemplate);
type Line = { account: string; debit: number; credit: number; dimensions: object };
type Call = Parameters<Parameters<typeof overApi>[1]>[0];

const journalLines = async (call: Call, id: string): Promise<Line[]> =>
  ((await call("GET", `/api/v1/journals/${id}?company=A`)).body as { entry: { lines: Line[] } })
    .entry.lines;
const trial = async (call: Call, month: string) =>
  (await call("GET", `/api/v1/reports/trial?company=A&month=${month}&stage=unadjusted`)).body as {
    trial: { debit: number; credit: number; rows: { code: string; normalBalance: number }[] };
  };
/** Debit minus credit per account. */
function netByAccount(lines: readonly Line[]) {
  const net = new Map<string, number>();
  for (const line of lines)
    net.set(line.account, (net.get(line.account) ?? 0) + line.debit - line.credit);
  return Object.fromEntries(net);
}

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
