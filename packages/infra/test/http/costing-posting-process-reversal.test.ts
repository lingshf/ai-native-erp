// GL-COST-02 (D1057) AC3, AC5 over the production worker executor and HTTP API: a process
// costing run reverses through the correction chain as a PROCCOST journal, once, the posting and
// reversal receipts replay unchanged after both periods close and an account retires, and its journal
// refuses a manual correction through the existing module check.
import { JournalService } from "@erp/core/application";
import type { CostingPostingReceipt } from "@erp/core/contracts/costing-posting";
import { costingReversalPreviewSchema } from "@erp/core/contracts/costing-posting-schema";
import { describe, expect, it } from "vitest";
import { journalTools } from "../../src/storage/journals.ts";
import {
  costingHttp,
  costingLedgerSteps,
  derivedReversal,
  expectCostingJournal,
  processAccounts,
  processRequest,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { expectFxError, overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-glcost02-reversal", seedCostingTemplate);
const steps = costingLedgerSteps(env);
const request = processRequest();
const REVERSAL_DATE = "2026-12-01";
const receiptOf = (body: unknown) => body as CostingPostingReceipt;

describe("GL-COST-02 reversal (AC4, AC6)", () => {
  it("reverses once with conversion lines; both receipts replay after close and retirement", async () => {
    const posting = { body: {} as CostingPostingReceipt, fingerprint: "" };
    const reversal = { body: {}, fingerprint: "" };
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      posting.fingerprint = (await http.preview(request)).fingerprint;
      const created = await call("POST", http.url, {
        ...request,
        fingerprint: posting.fingerprint,
      });
      posting.body = receiptOf(created.body);
    });
    const { runId, journalId } = posting.body;
    const derived = derivedReversal("A", runId, REVERSAL_DATE);
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const shown = await http.previewReversal(runId, REVERSAL_DATE);
      expect(costingReversalPreviewSchema.parse(shown)).toEqual(shown);
      expect(shown).toMatchObject({ status: "ok", sourceType: "processCosting" });
      expect(shown.status === "ok" && shown.lines.map((each) => each.role)).toContain("conversion");
      reversal.fingerprint = shown.status === "ok" ? shown.fingerprint : "";
      const sent = { accountingDate: REVERSAL_DATE, fingerprint: reversal.fingerprint };
      const created = await call("POST", `${http.url}/${runId}/reversal`, sent);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      expect(created.body).toEqual({ runId, journalId: derived.journalId });
      reversal.body = created.body as object;
      const sourceRef = `PROCCOST:${runId}:reversal`;
      await expectCostingJournal(call, "A", derived.journalId, sourceRef, "PROCCOST");
      expectFxError(await http.reverse(runId, "2026-12-02"), 409, {
        reason: "already_reversed",
        runId,
      });
    });
    const chain = await env.store.read((repo) => repo.journalChain("A", journalId));
    expect(
      chain.map(({ originalId, outputId, operation }) => [originalId, outputId, operation]),
    ).toEqual([[journalId, derived.journalId, "reverse"]]);
    await steps.closePeriod("A", "2026-11");
    await steps.closePeriod("A", "2026-12");
    await steps.changeAccount("A", processAccounts.conversion, { active: false });
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      const { url } = costingHttp(call, "A");
      const posted = await call("POST", url, { ...request, fingerprint: posting.fingerprint });
      expect(posted.status, JSON.stringify(posted.body)).toBe(200);
      expect(posted.body).toEqual(posting.body);
      const sent = { accountingDate: REVERSAL_DATE, fingerprint: reversal.fingerprint };
      const reversed = await call("POST", `${url}/${runId}/reversal`, sent);
      expect(reversed.status, JSON.stringify(reversed.body)).toBe(200);
      expect(reversed.body).toEqual(reversal.body);
    });
    expect(await steps.counts()).toEqual(counts);
  });

  it("refuses a manual correction of a PROCCOST journal through the existing module check", async () => {
    const other = processRequest({ sourceRef: "PC-2026-11-M" });
    const { journalId } = await steps.postInProcess("A", other).then(receiptOf);
    const reverse = {
      id: journalTools.id(),
      revision: 0,
      sourceRef: "MANUAL-REVERSE-PROCCOST",
      date: REVERSAL_DATE,
      memo: "Manual reversal",
      kind: "normal",
      operation: "reverse",
      originalId: journalId,
      headerDimensions: {},
      lines: [],
    } as const;
    await expect(
      new JournalService(env.store, journalTools).preview("A", reverse),
    ).rejects.toMatchObject({
      issue: { rule: "source" },
    });
  });
});
