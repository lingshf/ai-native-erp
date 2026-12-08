import type {
  CostingPostingReceipt,
  CostingPostingRunPage,
} from "@erp/core/contracts/costing-posting";
import {
  costingPreviewResultSchema,
  costingReversalPreviewSchema,
  costingRunDetailSchema,
} from "@erp/core/contracts/costing-posting-schema";
import { ma8OpeningNotCompleted } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  CONTROL_INVENTORY,
  costingHttp,
  costingLedgerSteps,
  costingRequest,
  derivedPosting,
  expectCostingJournal,
  processAccounts,
  processRequest,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { expectFxError, overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-glcost02-http", seedCostingTemplate);
const steps = costingLedgerSteps(env);
const request = processRequest();
const REVERSAL_DATE = "2026-12-01";
const receiptOf = (body: unknown) => body as CostingPostingReceipt;
const line = (role: string, debit: string, credit: string) => ({ role, debit, credit });

describe("GL-COST-02 request shapes (AC5)", () => {
  it("rejects a job request with a method and a process request without one or with job parts", async () => {
    const { method: _, ...noMethod } = request;
    const fingerprint = "0".repeat(64);
    const malformed = [
      { ...costingRequest(), method: "fifo" },
      noMethod,
      { ...request, inputs: costingRequest().inputs },
      { ...request, accounts: { ...processAccounts, labour: "2211" } },
      { ...request, method: "standard" },
    ];
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      const { url } = costingHttp(call, "A");
      for (const sent of malformed) {
        const shown = await call("POST", `${url}/preview`, sent);
        expect(shown.status, JSON.stringify(sent)).toBe(400);
        expect((await call("POST", url, { ...sent, fingerprint })).status).toBe(400);
      }
    });
    expect(await steps.counts()).toEqual(counts);
  });

  it("refuses FIFO with an unfinished opening balance in preview and confirm, writing nothing", async () => {
    const refused = processRequest({ inputs: ma8OpeningNotCompleted.inputs });
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      expect(await http.preview(refused)).toEqual({
        status: "invalid",
        issues: [{ path: "method", code: "method_not_applicable", reason: "openingNotCompleted" }],
      });
      expectFxError(
        await call("POST", http.url, { ...refused, fingerprint: "0".repeat(64) }),
        400,
        { reason: "method_not_applicable", path: "method" },
      );
      const average = await http.preview({ ...refused, method: "weightedAverage" });
      expect(average).toMatchObject({ status: "ok", method: "weightedAverage" });
    });
    expect(await steps.counts()).toEqual(counts);
  });
});

describe("GL-COST-02 posting (AC4, AC6)", () => {
  it("posts MA-8 FIFO as a PROCCOST journal under derived ids, beside a job run of the same batch", async () => {
    const derived = derivedPosting("A", request);
    const job = costingRequest({ sourceRef: request.sourceRef });
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const shown = await http.preview(request);
      expect((await http.preview(request)).fingerprint).toBe(shown.fingerprint);
      expect(costingPreviewResultSchema.parse(shown)).toEqual(shown);
      expect(shown).toMatchObject({
        status: "ok",
        sourceType: "processCosting",
        method: "fifo",
        figures: {
          openingWip: "5480.00",
          totalCost: "54480.00",
          completed: "43680.00",
          postedEndingWip: "10800.00",
          roundingAdjustment: "0.00",
        },
      });
      expect(
        shown.status === "ok" &&
          shown.lines.map(({ role, debit, credit }) => ({ role, debit, credit })),
      ).toEqual([
        line("finishedGoods", "43680.00", "0.00"),
        line("workInProcess", "5320.00", "0.00"),
        line("rawMaterials", "0.00", "26000.00"),
        line("conversion", "0.00", "23000.00"),
      ]);
      const created = await http.post(request);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      expect(created.body).toEqual({ runId: derived.runId, journalId: derived.journalId });
      const sourceRef = `PROCCOST:${derived.runId}:posting`;
      await expectCostingJournal(call, "A", derived.journalId, sourceRef, "PROCCOST");
      expect((await http.post(job)).status).toBe(201);
      const detail = (await call("GET", `${http.url}/${derived.runId}`)).body;
      expect(costingRunDetailSchema.parse(detail)).toEqual(detail);
      expect(detail).toMatchObject({
        sourceType: "processCosting",
        method: "fifo",
        accounts: processAccounts,
      });
      const page = (await call("GET", http.url)).body as CostingPostingRunPage;
      expect(page.items.map((item) => item.sourceType).sort()).toEqual([
        "jobCosting",
        "processCosting",
      ]);
    });
  });

  it("replays the same request, refuses another method under the batch, and a stale fingerprint", async () => {
    let first = { runId: "", fingerprint: "" };
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const { fingerprint } = await http.preview(request);
      const created = await call("POST", http.url, { ...request, fingerprint });
      first = { runId: receiptOf(created.body).runId, fingerprint };
      const again = await call("POST", http.url, { ...request, fingerprint });
      expect(again.status).toBe(200);
      expect(again.body).toEqual(created.body);
      expectFxError(await http.post({ ...request, method: "weightedAverage" }), 409, {
        reason: "already_posted",
        runId: first.runId,
      });
    });
    const other = processRequest({ sourceRef: "PC-2026-11-B" });
    let fingerprint = "";
    await overApi(env, async (call) => {
      fingerprint = (await costingHttp(call, "A").preview(other)).fingerprint;
    });
    await steps.changeAccount("A", processAccounts.conversion, { name: "制造费用（新）" });
    await overApi(env, async (call) => {
      const { url } = costingHttp(call, "A");
      expectFxError(await call("POST", url, { ...other, fingerprint }), 409, { reason: "stale" });
    });
  });

  it("refuses account_kind, account_control, account_manual and account_duplicate", async () => {
    await steps.changeAccount("A", processAccounts.workInProcess, { manualAllowed: false });
    const cases = [
      [{ rawMaterials: "5101", conversion: "2211" }, "accounts.rawMaterials", "account_kind"],
      [{ finishedGoods: CONTROL_INVENTORY }, "accounts.finishedGoods", "account_control"],
      [{}, "accounts.workInProcess", "account_manual"],
      [{ conversion: processAccounts.rawMaterials }, "accounts.conversion", "account_duplicate"],
    ] as const;
    await overApi(env, async (call) => {
      for (const [patch, path, code] of cases) {
        const accounts = { ...processAccounts, ...patch };
        const shown = await costingHttp(call, "A").preview({ ...request, accounts });
        expect(shown).toMatchObject({ status: "invalid" });
        expect(JSON.stringify(shown)).toContain(`{"path":"${path}","code":"${code}"}`);
      }
    });
    expect((await steps.counts()).costing_posting_runs).toBe(0);
  });
});

describe("GL-COST-02 response schemas (AC6)", () => {
  it("parses the job responses as they are and refuses mixed source shapes", async () => {
    const job = costingRequest({ sourceRef: "JC-2026-11-S" });
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const shown = await http.preview(job);
      expect(costingPreviewResultSchema.parse(shown)).toEqual(shown);
      const mixed = { ...shown, sourceType: "jobCosting" };
      expect(costingPreviewResultSchema.safeParse(mixed).success).toBe(false);
      const invalid = await http.preview({
        ...job,
        inputs: { ...job.inputs, actualOverhead: "x" },
      });
      expect(costingPreviewResultSchema.parse(invalid)).toEqual(invalid);
      const { runId } = receiptOf((await http.post(job)).body);
      const detail = (await call("GET", `${http.url}/${runId}`)).body;
      expect(costingRunDetailSchema.parse(detail)).toEqual(detail);
      expect(detail).not.toHaveProperty("method");
      const reversal = await http.previewReversal(runId, REVERSAL_DATE);
      expect(costingReversalPreviewSchema.parse(reversal)).toEqual(reversal);
      expect(reversal).not.toHaveProperty("sourceType");
      await http.reverse(runId, REVERSAL_DATE);
      const reversed = await http.previewReversal(runId, REVERSAL_DATE);
      expect(reversed).toMatchObject({ status: "reversed" });
      expect(costingReversalPreviewSchema.parse(reversed)).toEqual(reversed);
      const process = await http.preview(processRequest({ sourceRef: "PC-2026-11-S" }));
      if (process.status !== "ok") throw new Error(JSON.stringify(process));
      const jobRoles = process.lines.map((each) => ({ ...each, role: "labour" }));
      expect(costingPreviewResultSchema.safeParse({ ...process, lines: jobRoles }).success).toBe(
        false,
      );
    });
  });
});
