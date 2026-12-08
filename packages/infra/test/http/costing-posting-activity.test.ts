// GL-COST-03 (D1060) AC2, AC3, AC5, AC6 over the production worker executor and HTTP API: MA-7's
// activity costing posts as an ABCCOST journal under derived ids, replays and refuses like the job
// and process runs, shares a batch with them, and keeps the case-10 length bounds on the wire.
import type { CostingPostingReceipt } from "@erp/core/contracts/costing-posting";
import {
  costingPreviewResultSchema,
  costingRunDetailSchema,
} from "@erp/core/contracts/costing-posting-schema";
import { describe, expect, it } from "vitest";
import {
  activityAccounts,
  activityRequest,
  withActivity,
} from "../support/costing-posting-activity.ts";
import {
  costingHttp,
  costingLedgerSteps,
  costingRequest,
  derivedPosting,
  expectCostingJournal,
  processRequest,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { expectFxError, overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-glcost03-http", seedCostingTemplate);
const steps = costingLedgerSteps(env);
const request = activityRequest();
const receiptOf = (body: unknown) => body as CostingPostingReceipt;
const line = (role: string, debit: string, credit: string, activity: number | null) => ({
  role,
  debit,
  credit,
  activity,
});
const shape = (lines: readonly { role: string; debit: string; credit: string }[]) =>
  lines.map(({ role, debit, credit, ...rest }) => ({
    role,
    debit,
    credit,
    activity: (rest as { activity: number | null }).activity,
  }));

describe("GL-COST-03 request shapes (AC6)", () => {
  it("answers 400 to a method, missing pools, job parts or an 81-unit driver, writing nothing", async () => {
    const { pools: _, ...noPools } = activityAccounts;
    const driver = `${"准".repeat(40)}${" ".repeat(41)}`;
    const malformed = [
      { ...request, method: "fifo" },
      { ...request, accounts: noPools },
      { ...request, inputs: { ...request.inputs, jobs: costingRequest().inputs.jobs } },
      { ...request, inputs: withActivity(0, { driver }) },
    ];
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      const { url } = costingHttp(call, "A");
      for (const sent of malformed) {
        expect((await call("POST", `${url}/preview`, sent)).status, JSON.stringify(sent)).toBe(400);
        const confirmed = await call("POST", url, { ...sent, fingerprint: "0".repeat(64) });
        expect(confirmed.status).toBe(400);
      }
    });
    expect(await steps.counts()).toEqual(counts);
  });

  it("takes a 41-unit trimmed name, 20 emoji and an 80-unit driver; a 41-character name is an input issue", async () => {
    const trimmed = withActivity(0, { name: `${"准".repeat(40)} ` });
    const emoji = {
      ...trimmed,
      products: [{ ...trimmed.products[0]!, name: "😀".repeat(20) }, trimmed.products[1]!],
    };
    const driver = withActivity(0, { driver: `${"准".repeat(40)}${" ".repeat(40)}` });
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      for (const inputs of [emoji, driver])
        expect(await http.preview({ ...request, inputs })).toMatchObject({ status: "ok" });
      const sent = activityRequest({ sourceRef: "ABC-2026-11-L", inputs: emoji });
      const created = await http.post(sent);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      const detail = (await call("GET", `${http.url}/${receiptOf(created.body).runId}`)).body;
      expect(detail).toMatchObject({
        inputs: { activities: [{ name: "准".repeat(40) }, {}, {}] },
      });
      const long = await http.preview({
        ...request,
        inputs: withActivity(0, { name: "准".repeat(41) }),
      });
      expect(long).toMatchObject({ status: "invalid" });
      expect(long.status === "invalid" && long.issues).toEqual([
        expect.objectContaining({ path: "inputs", table: "activities", row: 1, field: "name" }),
      ]);
    });
  });
});

describe("GL-COST-03 posting (AC3, AC5, AC6)", () => {
  it("posts MA-7 as an ABCCOST journal under derived ids, one credit per activity", async () => {
    const derived = derivedPosting("A", request);
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const shown = await http.preview(request);
      expect((await http.preview(request)).fingerprint).toBe(shown.fingerprint);
      expect(costingPreviewResultSchema.parse(shown)).toEqual(shown);
      expect(shown).toMatchObject({
        status: "ok",
        sourceType: "activityCosting",
        figures: {
          totalCost: "100000.00",
          products: [
            { name: "A（标准款）", abcOverhead: "58000.00" },
            { name: "B（定制款）", abcOverhead: "42000.00" },
          ],
          allocatedShown: "100000.00",
          roundingAdjustment: "0.00",
        },
      });
      expect(shown.status === "ok" && shape(shown.lines)).toEqual([
        line("workInProcess", "100000.00", "0.00", null),
        line("activityPool", "0.00", "30000.00", 1),
        line("activityPool", "0.00", "20000.00", 2),
        line("activityPool", "0.00", "50000.00", 3),
      ]);
      const created = await http.post(request);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      expect(created.body).toEqual({ runId: derived.runId, journalId: derived.journalId });
      const sourceRef = `ABCCOST:${derived.runId}:posting`;
      await expectCostingJournal(call, "A", derived.journalId, sourceRef, "ABCCOST");
      const detail = (await call("GET", `${http.url}/${derived.runId}`)).body;
      expect(costingRunDetailSchema.parse(detail)).toEqual(detail);
      expect(detail).toMatchObject({ sourceType: "activityCosting", accounts: activityAccounts });
    });
  });

  it("replays the same request and refuses other pools under the batch as already_posted", async () => {
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const { fingerprint } = await http.preview(request);
      const created = await call("POST", http.url, { ...request, fingerprint });
      expect(created.status).toBe(201);
      const again = await call("POST", http.url, { ...request, fingerprint });
      expect(again.status).toBe(200);
      expect(again.body).toEqual(created.body);
      const other = { ...activityAccounts, pools: ["5101", "5401", "5101"] };
      expectFxError(await http.post({ ...request, accounts: other }), 409, {
        reason: "already_posted",
        runId: receiptOf(created.body).runId,
      });
    });
  });

  it("posts one batch once per source type and keeps the job and process command keys", async () => {
    const sourceRef = "SHARED-2026-11";
    const sent = [
      costingRequest({ sourceRef }),
      processRequest({ sourceRef }),
      activityRequest({ sourceRef }),
    ];
    expect(derivedPosting("A", costingRequest()).commandKey).toBe(
      "1e0f578eca4da27ca347e318963398a6a9f37d246187c4fb3483ff7617a2b15c",
    );
    expect(derivedPosting("A", processRequest()).commandKey).toBe(
      "563b2771fc7c33a64533b73343f9cccf5bbb2c186bac99ccd6b62c42bcd3a4e9",
    );
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      for (const each of sent) {
        const created = await http.post(each);
        expect(created.status, JSON.stringify(created.body)).toBe(201);
      }
    });
    expect((await steps.counts()).costing_posting_runs).toBe(3);
  });
});

describe("GL-COST-03 pool accounts (AC2)", () => {
  it("refuses a pool count mismatch alone, duplicates of work in process, and a zero-cost pool", async () => {
    const cases = [
      [{ pools: ["5101", "5101"] }, request.inputs, [["accounts.pools", "pool_count_mismatch"]]],
      [
        { workInProcess: "5101", pools: ["5101", "5401", "5101"] },
        request.inputs,
        [
          ["accounts.workInProcess", "account_kind"],
          ["accounts.pools.0", "account_duplicate"],
          ["accounts.pools.2", "account_duplicate"],
        ],
      ],
      [
        { pools: ["5101", "2211", "5101"] },
        withActivity(1, { cost: "0" }),
        [["accounts.pools.1", "account_kind"]],
      ],
    ] as const;
    await overApi(env, async (call) => {
      for (const [patch, inputs, expected] of cases) {
        const accounts = { ...activityAccounts, ...patch };
        const shown = await costingHttp(call, "A").preview({ ...request, inputs, accounts });
        expect(shown).toEqual({
          status: "invalid",
          issues: expected.map(([path, code]) => ({ path, code })),
        });
      }
      const mixed = { ...activityAccounts, pools: ["5101", "5401", "5101"] };
      expect(await costingHttp(call, "A").preview({ ...request, accounts: mixed })).toMatchObject({
        status: "ok",
      });
    });
    expect((await steps.counts()).costing_posting_runs).toBe(0);
  });
});
