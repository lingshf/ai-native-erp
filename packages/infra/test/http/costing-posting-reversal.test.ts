// GL-COST-01 (D1049–D1051) AC4, AC6: the reversal goes through the correction chain under ids
// derived from the run and date, the run list pages by a stable composite cursor, and the period,
// amount, currency and manual-correction rules refuse before anything is written.
import { JournalService, MasterDataService } from "@erp/core/application";
import type {
  CostingPostingReceipt,
  CostingPostingRunPage,
} from "@erp/core/contracts/costing-posting";
import { describe, expect, it } from "vitest";
import { journalTools } from "../../src/storage/journals.ts";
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

const env = useInventoryLedger("erp-glcost01-reversal", seedCostingTemplate);
const steps = costingLedgerSteps(env);
const request = costingRequest();
const REVERSAL_DATE = "2026-12-01";
const receiptOf = (body: unknown) => body as CostingPostingReceipt;

describe("GL-COST-01 reversal (AC4)", () => {
  it("reverses once under derived ids, replays after the reversal period closes, refuses a new date", async () => {
    const { runId } = await steps.postInProcess("A", request).then(receiptOf);
    const derived = derivedReversal("A", runId, REVERSAL_DATE);
    let fingerprint = "";
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const one = await http.previewReversal(runId, REVERSAL_DATE);
      const two = await http.previewReversal(runId, REVERSAL_DATE);
      expect(one.status).toBe("ok");
      expect(two).toEqual(one);
      fingerprint = two.status === "ok" ? two.fingerprint : "";
      const url = `${http.url}/${runId}/reversal`;
      const created = await call("POST", url, { accountingDate: REVERSAL_DATE, fingerprint });
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      expect(created.body).toEqual({ runId, journalId: derived.journalId });
      await expectCostingJournal(call, "A", derived.journalId, `JOBCOST:${runId}:reversal`);
      const again = await call("POST", url, { accountingDate: REVERSAL_DATE, fingerprint });
      expect(again.status).toBe(200);
      expect(again.body).toEqual(created.body);
    });
    const run = await steps.service().run("A", runId);
    const chain = await env.store.read((repo) => repo.journalChain("A", run.postingJournalId));
    expect(
      chain.map(({ originalId, outputId, operation }) => [originalId, outputId, operation]),
    ).toEqual([[run.postingJournalId, derived.journalId, "reverse"]]);
    expect(run.reversalJournalId).toBe(derived.journalId);
    await steps.closePeriod("A", "2026-12");
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const url = `${http.url}/${runId}/reversal`;
      const again = await call("POST", url, { accountingDate: REVERSAL_DATE, fingerprint });
      expect(again.status, JSON.stringify(again.body)).toBe(200);
      expect(again.body).toEqual({ runId, journalId: derived.journalId });
      expect(await http.previewReversal(runId, "2026-12-02")).toEqual({
        status: "reversed",
        existing: { journalId: derived.journalId, sameCommand: false },
      });
      const other = { accountingDate: "2026-12-02", fingerprint };
      expectFxError(await call("POST", url, other), 409, { reason: "already_reversed", runId });
    });
    expect(await steps.counts()).toEqual(counts);
  });

  it("refuses a manual correction of a JOBCOST journal through the existing module check", async () => {
    const { journalId } = await steps.postInProcess("A", request).then(receiptOf);
    const journals = new JournalService(env.store, journalTools);
    const reverse = {
      id: journalTools.id(),
      revision: 0,
      sourceRef: "MANUAL-REVERSE-JOBCOST",
      date: REVERSAL_DATE,
      memo: "Manual reversal",
      kind: "normal",
      operation: "reverse",
      originalId: journalId,
      headerDimensions: {},
      lines: [],
    } as const;
    await expect(journals.preview("A", reverse)).rejects.toMatchObject({
      issue: { rule: "source" },
    });
  });
});

describe("GL-COST-01 / GL-COST-02 run list paging (AC6, D1057 AC5)", () => {
  it("pages 51 job and process runs of one date into 50 and 1 without repeats or gaps", async () => {
    const posted = new Set<string>();
    for (let index = 0; index < 51; index += 1) {
      const suffix = String(index).padStart(2, "0");
      const sent =
        index % 2 === 0
          ? costingRequest({ sourceRef: `JC-2026-11-${suffix}` })
          : processRequest({ sourceRef: `PC-2026-11-${suffix}` });
      posted.add(receiptOf(await steps.postInProcess("A", sent)).runId);
    }
    await overApi(env, async (call) => {
      const { url } = costingHttp(call, "A");
      const first = (await call("GET", url)).body as CostingPostingRunPage;
      expect(first.items).toHaveLength(50);
      expect(first.nextCursor).toEqual(expect.any(String));
      const reply = await call("GET", `${url}?cursor=${first.nextCursor}`);
      const second = reply.body as CostingPostingRunPage;
      expect(second).toMatchObject({ nextCursor: null });
      const seen = [...first.items, ...second.items].map((item) => item.runId);
      expect(seen).toHaveLength(51);
      expect(new Set(seen)).toEqual(posted);
      const sources = [...first.items, ...second.items].map((item) => item.sourceType);
      expect(sources.filter((each) => each === "processCosting")).toHaveLength(25);
    });
  });
});

describe("GL-COST-01 period, amount and currency rules (AC2)", () => {
  it("refuses a closed period, nothing to post and an amount past the safe range", async () => {
    const zero = { status: "sold", units: "1", directMaterials: "0", directLabour: "0" } as const;
    const empty = {
      budgetedOverhead: "1000.00",
      budgetedLabourHours: "100.00",
      actualOverhead: "0",
      jobs: [{ ...zero, labourHours: "0" }],
    };
    const huge = {
      budgetedOverhead: "999999999.99",
      budgetedLabourHours: "0.01",
      actualOverhead: "0",
      jobs: [{ ...zero, status: "inProcess", labourHours: "10000.00" }],
    } as const;
    await steps.closePeriod("A", "2026-11");
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const closed = await call("POST", `${http.url}/preview`, request);
      expect(closed.status, JSON.stringify(closed.body)).toBe(400);
      expect(closed.body).toMatchObject({
        fieldErrors: [{ path: "date", messageKey: "api.error.journals.period" }],
      });
      expect(
        await http.preview(costingRequest({ accountingDate: "2026-12-31", inputs: empty })),
      ).toEqual({ status: "invalid", issues: [{ path: "lines", code: "nothing_to_post" }] });
      const tooLarge = costingRequest({ accountingDate: "2026-12-31", inputs: huge });
      expect(await http.preview(tooLarge)).toEqual({
        status: "invalid",
        issues: [
          {
            path: "lines",
            code: "amount_too_large",
            roles: ["workInProcess", "costOfGoodsSold"],
          },
        ],
      });
    });
    expect(await steps.counts()).toEqual(counts);
  });

  it("refuses a company whose currency is not kept in hundredths as currency_scale", async () => {
    await new MasterDataService(env.store).createCompany({
      code: "J",
      name: "Company J",
      currency: "JPY",
      scale: 0,
      year: 2026,
      closeMode: "annual",
    });
    await overApi(env, async (call) => {
      const shown = await costingHttp(call, "J").preview(request);
      expect(shown).toMatchObject({ status: "invalid" });
      expect(JSON.stringify(shown)).toContain('{"path":"company","code":"currency_scale"}');
    });
  });

  it("refuses an MA-15 field error before any key is derived, in preview and confirm", async () => {
    const bad = costingRequest({ inputs: { ...request.inputs, actualOverhead: "abc" } });
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const shown = await http.preview(bad);
      expect(shown).toEqual({
        status: "invalid",
        issues: [{ path: "inputs", field: "actualOverhead", code: "invalid_decimal" }],
      });
      expectFxError(await call("POST", http.url, { ...bad, fingerprint: "0".repeat(64) }), 400, {
        reason: "invalid_decimal",
        path: "inputs",
      });
    });
    expect(await steps.counts()).toEqual(counts);
  });
});
