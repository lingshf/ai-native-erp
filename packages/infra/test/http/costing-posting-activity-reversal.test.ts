// GL-COST-03 (D1060) AC5 over the production worker executor and HTTP API: an activity costing run
// reverses through the correction chain as an ABCCOST journal, once, the posting and reversal
// receipts replay unchanged after both periods close and a pool account retires, its journal refuses
// a manual correction, and the run list pages across the three source types.
import { JournalService } from "@erp/core/application";
import type {
  CostingPostingReceipt,
  CostingPostingRunPage,
} from "@erp/core/contracts/costing-posting";
import { costingReversalPreviewSchema } from "@erp/core/contracts/costing-posting-schema";
import { describe, expect, it } from "vitest";
import { journalTools } from "../../src/storage/journals.ts";
import { activityRequest } from "../support/costing-posting-activity.ts";
import {
  costingHttp,
  costingLedgerSteps,
  costingRequest,
  derivedReversal,
  expectCostingJournal,
  processRequest,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { expectFxError, overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-glcost03-reversal", seedCostingTemplate);
const steps = costingLedgerSteps(env);
const request = activityRequest();
const REVERSAL_DATE = "2026-12-01";
const receiptOf = (body: unknown) => body as CostingPostingReceipt;

describe("GL-COST-03 reversal (AC5)", () => {
  it("reverses once with pool lines; both receipts replay after close and retirement", async () => {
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
      expect(shown).toMatchObject({ status: "ok", sourceType: "activityCosting" });
      expect(shown.status === "ok" && shown.lines.map((each) => each.role)).toEqual([
        "workInProcess",
        "activityPool",
        "activityPool",
        "activityPool",
      ]);
      reversal.fingerprint = shown.status === "ok" ? shown.fingerprint : "";
      const sent = { accountingDate: REVERSAL_DATE, fingerprint: reversal.fingerprint };
      const created = await call("POST", `${http.url}/${runId}/reversal`, sent);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      expect(created.body).toEqual({ runId, journalId: derived.journalId });
      reversal.body = created.body as object;
      const sourceRef = `ABCCOST:${runId}:reversal`;
      await expectCostingJournal(call, "A", derived.journalId, sourceRef, "ABCCOST");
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
    await steps.changeAccount("A", "5101", { active: false });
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

  it("refuses a manual correction of an ABCCOST journal through the existing module check", async () => {
    const other = activityRequest({ sourceRef: "ABC-2026-11-M" });
    const { journalId } = await steps.postInProcess("A", other).then(receiptOf);
    const reverse = {
      id: journalTools.id(),
      revision: 0,
      sourceRef: "MANUAL-REVERSE-ABCCOST",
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

describe("GL-COST-03 run list paging (AC5)", () => {
  it("pages 51 runs of the three source types into 50 and 1 without repeats or gaps", async () => {
    const posted = new Set<string>();
    const kinds = [costingRequest, processRequest, activityRequest] as const;
    const prefixes = ["JC", "PC", "ABC"] as const;
    for (let index = 0; index < 51; index += 1) {
      const sourceRef = `${prefixes[index % 3]}-2026-11-P${String(index).padStart(2, "0")}`;
      const sent = kinds[index % 3]!({ sourceRef });
      posted.add(receiptOf(await steps.postInProcess("B", sent)).runId);
    }
    await overApi(env, async (call) => {
      const { url } = costingHttp(call, "B");
      const first = (await call("GET", url)).body as CostingPostingRunPage;
      expect(first.items).toHaveLength(50);
      const reply = await call("GET", `${url}?cursor=${first.nextCursor}`);
      const second = reply.body as CostingPostingRunPage;
      expect(second).toMatchObject({ nextCursor: null });
      const items = [...first.items, ...second.items];
      expect(items).toHaveLength(51);
      expect(new Set(items.map((item) => item.runId))).toEqual(posted);
      const activity = items.filter((item) => item.sourceType === "activityCosting");
      expect(activity).toHaveLength(17);
    });
  });
});
