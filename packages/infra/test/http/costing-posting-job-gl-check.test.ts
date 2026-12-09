import type { CostingPostingPreviewResult, JobGlCheck } from "@erp/core/contracts/costing-posting";
import { costingPreviewResultSchema } from "@erp/core/contracts/costing-posting-schema";
import { describe, expect, it } from "vitest";
import {
  type GlCost05Month,
  glCost05Request,
  seedGlCost05Month,
} from "../support/costing-job-gl-check.ts";
import { costingHttp, seedCostingTemplate } from "../support/costing-posting-ledger.ts";
import { type Call, overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

// GL-COST-05 (D1087) AC1, AC3: the job costing preview's general ledger check over HTTP for §3's
// cases 1–5, against hand-computed constants (WIP 1,100.00; transfers 4,100.00 / 2,100.00 /
// 1,150.00), and what the check leaves alone: the fingerprint and the confirm body.
const env = useInventoryLedger("erp-glcost05-http", seedCostingTemplate);

type Shown = CostingPostingPreviewResult & { glCheck?: JobGlCheck; fingerprint?: string };

/** One preview over an API that is already running. */
async function previewWith(call: Call, request = glCost05Request()) {
  const shown = await costingHttp(call, "A").preview(request);
  expect(costingPreviewResultSchema.safeParse(shown).success).toBe(true);
  return shown as Shown;
}

/** One preview over its own API, so the month can be seeded between previews. */
async function preview(request = glCost05Request()) {
  let shown: Shown | undefined;
  await overApi(env, async (call) => {
    shown = await previewWith(call, request);
  });
  return shown as Shown;
}
const row = (ledger: string, costing: string, difference: string) => ({
  ledger,
  costing,
  difference,
});
const wip = (opening: ReturnType<typeof row>, afterPosting: ReturnType<typeof row>) => ({
  account: "1410",
  opening,
  afterPosting,
});
const transfer = (account: string, monthBalance: string, allocated: string, remaining: string) => ({
  account,
  monthBalance,
  allocated,
  remaining,
});
const agreeingWip = wip(row("0.00", "0.00", "0.00"), row("1100.00", "1100.00", "0.00"));
const rawMaterials = transfer("1403", "5000.00", "4100.00", "900.00");
const labour = transfer("2211", "2100.00", "2100.00", "0.00");
const overhead = transfer("5101", "1150.00", "1150.00", "0.00");

const cases: readonly [string, GlCost05Month, JobGlCheck][] = [
  [
    "1 agrees",
    "agrees",
    { workInProcess: agreeingWip, transfers: [rawMaterials, labour, overhead] },
  ],
  [
    "2 last month's work in process",
    "lastMonthWip",
    {
      workInProcess: wip(row("400.00", "0.00", "400.00"), row("1500.00", "1100.00", "400.00")),
      transfers: [rawMaterials, labour, overhead],
    },
  ],
  [
    "3 overhead differs",
    "overheadDiffers",
    {
      workInProcess: agreeingWip,
      transfers: [rawMaterials, labour, transfer("5101", "1200.00", "1150.00", "50.00")],
    },
  ],
  [
    "3 overhead short",
    "overheadShort",
    {
      workInProcess: agreeingWip,
      transfers: [rawMaterials, labour, transfer("5101", "1100.00", "1150.00", "-50.00")],
    },
  ],
  [
    "4 raw materials overdrawn",
    "overdrawn",
    {
      workInProcess: agreeingWip,
      transfers: [transfer("1403", "4000.00", "4100.00", "-100.00"), labour, overhead],
    },
  ],
  [
    "5 other entries this month",
    "otherEntries",
    {
      workInProcess: wip(row("0.00", "0.00", "0.00"), row("800.00", "1100.00", "-300.00")),
      transfers: [rawMaterials, labour, overhead],
    },
  ],
];

describe("GL-COST-05 job costing check (AC1)", () => {
  it.each(cases)("case %s", async (_name, month, expected) => {
    await seedGlCost05Month(env, "A", month);
    expect((await preview()).glCheck).toEqual(expected);
  });
});

describe("GL-COST-05 what the check leaves alone (AC3)", () => {
  it("keeps the fingerprint whatever the ledger holds, and refuses a confirm carrying the check", async () => {
    const before = await preview();
    await seedGlCost05Month(env, "A", "lastMonthWip");
    // The second preview shares the posting's API: each start opens a worker executor (about 1 s).
    await overApi(env, async (call) => {
      const after = await previewWith(call);
      expect(after.glCheck?.workInProcess.opening.difference).toBe("400.00");
      expect(after.fingerprint).toBe(before.fingerprint);
      expect(Object.keys(after)).toEqual(["status", "figures", "lines", "fingerprint", "glCheck"]);
      const http = costingHttp(call, "A");
      const sent = { ...glCost05Request(), fingerprint: after.fingerprint, glCheck: after.glCheck };
      expect((await call("POST", http.url, sent)).status).toBe(400);
      const posted = await http.post(glCost05Request());
      expect(posted.status, JSON.stringify(posted.body)).toBe(201);
      expect(Object.keys(posted.body as object)).toEqual(["runId", "journalId"]);
    });
  });
});
