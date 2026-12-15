import type { CostingPostingPreviewResult } from "@erp/core/contracts/costing-posting";
import { costingPreviewResultSchema } from "@erp/core/contracts/costing-posting-schema";
import { describe, expect, it } from "vitest";
import { activityRequest } from "../support/costing-posting-activity.ts";
import { postManualJournalOver } from "../support/costing-gl-check.ts";
import {
  costingHttp,
  costingRequest,
  processRequest,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { type Call, overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

// GL-COST-04 AC1–AC3: the general ledger check of process and activity costing previews over
// HTTP, against hand-computed MA-8 (O 5,480.00, P 10,800.00, WIP debit 5,320.00) and MA-7 (activity
// costs 30,000.00 / 20,000.00 / 50,000.00) figures.
// FLAKY-07 (D1201 ②): the pool-account case timed out at 15 s on main 8fac888; each case now runs on one API and posts its manual journals over HTTP.
const env = useInventoryLedger("erp-glcost04-http", seedCostingTemplate);
const row = (ledger: string, costing: string, difference: string) => ({
  ledger,
  costing,
  difference,
});
/** The baseline fingerprints, previewed on main 8512180 before this task. */
const BASELINE = {
  process: "c652ab4f8a4da91227d31d9b2ded1a48be0b0ca2d810fc6a83d4afabb67be34c",
  activity: "c156e7b54e2486e9b897c705c4b174755e8c863ba0f8ddc62e977a4c79fb5dd7",
  job: "866827374584e6dcbbaaf6ac84eaffb3fb4bf69d17f783d964635353dd3a4e57",
};
const RUN_KEYS = [
  "runId",
  "sourceType",
  "sourceRef",
  "period",
  "accountingDate",
  "postingJournalId",
  "reversalJournalId",
  "recordedAt",
];
const DETAIL_KEYS = {
  processCosting: [...RUN_KEYS, "method", "inputs", "accounts", "figures", "lines"],
  activityCosting: [...RUN_KEYS, "inputs", "accounts", "figures", "lines"],
  jobCosting: [...RUN_KEYS, "inputs", "accounts", "figures", "lines"],
};

type Request = Parameters<ReturnType<typeof costingHttp>["preview"]>[0];
type Shown = CostingPostingPreviewResult & { glCheck?: unknown };

/** One preview over an API that is already running. */
async function previewWith(call: Call, request: Request) {
  const shown = await costingHttp(call, "A").preview(request);
  expect(costingPreviewResultSchema.safeParse(shown).success).toBe(true);
  return shown as Shown;
}

/** Posts manual journals and previews in order on one API for `env`'s ledger. */
interface LedgerSession {
  journal(day: string, debit: string, credit: string, amount: string): Promise<void>;
  preview(request: Request): Promise<Shown>;
}

/**
 * Runs `steps` on one API for the whole case: each start opens a worker executor and loads the
 * services in it (2.5–2.9 s measured), and three starts pushed a case past 15 s on CI.
 */
function onOneApi(steps: (session: LedgerSession) => Promise<void>) {
  return overApi(env, (call) =>
    steps({
      journal: (day, debit, credit, amount) =>
        postManualJournalOver(call, "A", day, { debit, credit, amount }),
      preview: (request) => previewWith(call, request),
    }),
  );
}

describe("GL-COST-04 process costing check (AC1)", () => {
  it("shows the work in process account against the costing figures", () =>
    onOneApi(async ({ journal, preview }) => {
      expect((await preview(processRequest())).glCheck).toEqual({
        account: "1410",
        opening: row("0.00", "5480.00", "-5480.00"),
        afterPosting: row("5320.00", "10800.00", "-5480.00"),
      });
      await journal("2026-10-31", "1410", "1403", "5480.00");
      expect((await preview(processRequest())).glCheck).toEqual({
        account: "1410",
        opening: row("5480.00", "5480.00", "0.00"),
        afterPosting: row("10800.00", "10800.00", "0.00"),
      });
      await journal("2026-10-15", "1410", "1403", "500.00");
      expect((await preview(processRequest())).glCheck).toEqual({
        account: "1410",
        opening: row("5980.00", "5480.00", "500.00"),
        afterPosting: row("11300.00", "10800.00", "500.00"),
      });
    }));

  it("moves only the after-posting difference for a credit this month", () =>
    onOneApi(async ({ journal, preview }) => {
      await journal("2026-10-31", "1410", "1403", "5480.00");
      await journal("2026-11-15", "1403", "1410", "300.00");
      expect((await preview(processRequest())).glCheck).toEqual({
        account: "1410",
        opening: row("5480.00", "5480.00", "0.00"),
        afterPosting: row("10500.00", "10800.00", "-300.00"),
      });
    }));
});

describe("GL-COST-04 activity costing check (AC2)", () => {
  const pools = (...codes: string[]) =>
    activityRequest({ accounts: { workInProcess: "1410", pools: codes } });
  const pool = (account: string, monthBalance: string, allocated: string, remaining: string) => ({
    account,
    monthBalance,
    allocated,
    remaining,
  });

  it("nets each distinct pool account, first occurrence first", () =>
    onOneApi(async ({ journal, preview }) => {
      await journal("2026-11-10", "5101", "2211", "80000.00");
      await journal("2026-11-10", "5401", "2211", "20000.00");
      expect((await preview(pools("5101", "5401", "5101"))).glCheck).toEqual({
        pools: [
          pool("5101", "80000.00", "80000.00", "0.00"),
          pool("5401", "20000.00", "20000.00", "0.00"),
        ],
      });
      await journal("2026-11-12", "5401", "2211", "200.00");
      expect((await preview(pools("5101", "5401", "5101"))).glCheck).toEqual({
        pools: [
          pool("5101", "80000.00", "80000.00", "0.00"),
          pool("5401", "20200.00", "20000.00", "200.00"),
        ],
      });
      expect((await preview(pools("5401", "5101", "5101"))).glCheck).toEqual({
        pools: [
          pool("5401", "20200.00", "30000.00", "-9800.00"),
          pool("5101", "80000.00", "70000.00", "10000.00"),
        ],
      });
    }));

  it("sums the activities that share one account into one row", () =>
    onOneApi(async ({ preview }) => {
      expect((await preview(activityRequest())).glCheck).toEqual({
        pools: [pool("5101", "0.00", "100000.00", "-100000.00")],
      });
    }));
});

describe("GL-COST-04 what the check leaves alone (AC3)", () => {
  // One API for the whole case: each start opens a worker executor (about 1 s), and eight starts
  // pushed this case past the 15 s test timeout on CI.
  it("keeps the fingerprints, and omits the check once a run exists either way", async () => {
    await overApi(env, async (call) => {
      const process = await previewWith(call, processRequest());
      const activity = await previewWith(call, activityRequest());
      const job = await previewWith(call, costingRequest());
      expect(
        [process, activity, job].map((shown) => "fingerprint" in shown && shown.fingerprint),
      ).toEqual([BASELINE.process, BASELINE.activity, BASELINE.job]);
      // GL-COST-05 (D1087): the job costing preview now carries the optional check too.
      expect(Object.keys(job)).toEqual(["status", "figures", "lines", "fingerprint", "glCheck"]);
      const http = costingHttp(call, "A");
      const glCheck = "glCheck" in process ? process.glCheck : undefined;
      const sent = { ...processRequest(), fingerprint: BASELINE.process, glCheck };
      expect((await call("POST", http.url, sent)).status).toBe(400);
      for (const request of [processRequest(), activityRequest(), costingRequest()]) {
        const posted = await http.post(request);
        expect(posted.status, JSON.stringify(posted.body)).toBe(201);
        const { runId } = posted.body as { runId: string };
        const detail = (await call("GET", `${http.url}/${runId}`)).body as object;
        expect(Object.keys(detail)).toEqual(DETAIL_KEYS[request.sourceType]);
        const reversal = await http.previewReversal(runId, "2026-12-01");
        expect(Object.keys(reversal)).not.toContain("glCheck");
      }
      const again = [
        processRequest(),
        processRequest({ method: "weightedAverage" }),
        activityRequest(),
        activityRequest({ accounts: { workInProcess: "1410", pools: ["5101", "5401", "5101"] } }),
      ];
      for (const request of again) {
        const shown = await previewWith(call, request);
        expect(shown).toMatchObject({
          existing: { sameCommand: request === again[0] || request === again[2] },
        });
        expect(shown).not.toHaveProperty("glCheck");
      }
    });
  });
});
