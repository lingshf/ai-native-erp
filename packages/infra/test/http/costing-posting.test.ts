// GL-COST-01 (D1049–D1051) AC2, AC3, AC5 over the production worker executor and HTTP API: the
// committed run is read before the fingerprint, ids are derived per company and command, and the
// §3 account and §2a plan checks refuse before anything is written.
import Database from "better-sqlite3";
import { DimensionService } from "@erp/core/application";
import type { CostingPostingReceipt } from "@erp/core/contracts/costing-posting";
import { describe, expect, it } from "vitest";
import {
  CONTROL_INVENTORY,
  costingAccounts,
  costingHttp,
  costingLedgerSteps,
  costingRequest,
  derivedPosting,
  expectCostingJournal,
  seedCostingTemplate,
} from "../support/costing-posting-ledger.ts";
import { expectFxError, overApi } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const env = useInventoryLedger("erp-glcost01-http", seedCostingTemplate);
const steps = costingLedgerSteps(env);
const request = costingRequest();
const receiptOf = (body: unknown) => body as CostingPostingReceipt;

describe("GL-COST-01 posting idempotency (AC5)", () => {
  it("replays the same request after a lost response, a closed period and a retired account", async () => {
    let first = { runId: "", journalId: "", fingerprint: "" };
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const { fingerprint } = await http.preview(request);
      const created = await call("POST", http.url, { ...request, fingerprint });
      first = { ...receiptOf(created.body), fingerprint };
    });
    await steps.closePeriod("A", "2026-11");
    await steps.changeAccount("A", costingAccounts.labour, { active: false });
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      const { url } = costingHttp(call, "A");
      const again = await call("POST", url, { ...request, fingerprint: first.fingerprint });
      expect(again.status, JSON.stringify(again.body)).toBe(200);
      expect(again.body).toEqual({ runId: first.runId, journalId: first.journalId });
    });
    expect(await steps.counts()).toEqual(counts);
  });

  it("refuses a different request under the same batch and period as already_posted", async () => {
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const { runId } = receiptOf((await http.post(request)).body);
      const otherInputs = { ...request.inputs, actualOverhead: "61500.00" };
      expectFxError(await http.post({ ...request, inputs: otherInputs }), 409, {
        reason: "already_posted",
        runId,
      });
      expect((await http.preview(request)).existing).toEqual({ runId, sameCommand: true });
    });
  });

  it("derives the run and journal ids, readable through the journal detail endpoint", async () => {
    const derived = derivedPosting("A", request);
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const one = await http.preview(request);
      const two = await http.preview(request);
      expect(two.fingerprint).toBe(one.fingerprint);
      const created = await call("POST", http.url, { ...request, fingerprint: two.fingerprint });
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      expect(created.body).toEqual({ runId: derived.runId, journalId: derived.journalId });
      await expectCostingJournal(call, "A", derived.journalId, `JOBCOST:${derived.runId}:posting`);
    });
  });

  it("posts and reverses the same request in two companies under different ids and receipts", async () => {
    const ids = { A: derivedPosting("A", request), B: derivedPosting("B", request) };
    await overApi(env, async (call) => {
      for (const company of ["A", "B"] as const) {
        const http = costingHttp(call, company);
        const created = await http.post(request);
        expect(created.status, JSON.stringify(created.body)).toBe(201);
        expect(created.body).toEqual({
          runId: ids[company].runId,
          journalId: ids[company].journalId,
        });
        const reversed = await http.reverse(ids[company].runId, "2026-12-01");
        expect(reversed.status, JSON.stringify(reversed.body)).toBe(201);
      }
    });
    expect(new Set(Object.values(ids).flatMap((id) => [id.runId, id.journalId])).size).toBe(4);
    const stored = await withReadonly(env.ledger.filename, (raw) =>
      raw
        .prepare(
          "SELECT company_id,source_ref,idempotency_key FROM receipts WHERE source_ref LIKE 'JOBCOST:%' ORDER BY 1,2",
        )
        .raw()
        .all(),
    );
    const roles = (company: "A" | "B") =>
      stored.filter((row) => row[0] === company).map((row) => String(row[1]).split(":")[2]);
    expect(roles("A").sort()).toEqual(["posting", "reversal"]);
    expect(roles("B").sort()).toEqual(["posting", "reversal"]);
    expect(new Set(stored.map((row) => row[2])).size).toBe(4);
    expect(stored.map((row) => row[2])).toEqual(
      expect.arrayContaining([ids.A.receiptKey, ids.B.receiptKey]),
    );
  });

  it("answers id_collision, writing nothing, when the derived receipt key is taken", async () => {
    const { receiptKey } = derivedPosting("A", request);
    const raw = new Database(env.ledger.filename);
    try {
      raw
        .prepare(
          "INSERT INTO receipts(tenant_id,book_id,company_id,operation,receipt_key,principal,fingerprint,result,version,idempotency_key,source_ref) VALUES('LOCAL','LOCAL','A','journal.confirm',?,'LOCAL',?,'{}',1,?,'TAKEN')",
        )
        .run(receiptKey, "f".repeat(64), receiptKey);
    } finally {
      raw.close();
    }
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      expectFxError(await costingHttp(call, "A").post(request), 500, { reason: "id_collision" });
    });
    expect(await steps.counts()).toEqual(counts);
  });

  it("refuses a fingerprint taken before an account changed as stale", async () => {
    let fingerprint = "";
    await overApi(env, async (call) => {
      fingerprint = (await costingHttp(call, "A").preview(request)).fingerprint;
    });
    await steps.changeAccount("A", costingAccounts.overhead, { name: "制造费用（新）" });
    await overApi(env, async (call) => {
      const { url } = costingHttp(call, "A");
      expectFxError(await call("POST", url, { ...request, fingerprint }), 409, {
        reason: "stale",
      });
    });
  });
});

describe("GL-COST-01 account and plan checks (AC2)", () => {
  it("refuses account_manual, account_control, account_kind and account_duplicate", async () => {
    await steps.changeAccount("A", costingAccounts.workInProcess, { manualAllowed: false });
    const cases = [
      [{}, "accounts.workInProcess", "account_manual"],
      [{ finishedGoods: CONTROL_INVENTORY }, "accounts.finishedGoods", "account_control"],
      [{ finishedGoods: costingAccounts.labour }, "accounts.finishedGoods", "account_kind"],
      [
        { rawMaterials: costingAccounts.finishedGoods },
        "accounts.rawMaterials",
        "account_duplicate",
      ],
    ] as const;
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      for (const [patch, path, code] of cases) {
        const accounts = { ...costingAccounts, ...patch };
        const shown = await http.preview({ ...request, accounts });
        expect(shown).toMatchObject({ status: "invalid" });
        expect(JSON.stringify(shown)).toContain(`{"path":"${path}","code":"${code}"}`);
      }
      const confirm = { ...request, fingerprint: "0".repeat(64) };
      expectFxError(await call("POST", http.url, confirm), 400, {
        reason: "account_manual",
        path: "accounts.workInProcess",
      });
    });
    expect((await steps.counts()).costing_posting_runs).toBe(0);
  });

  it("refuses a planned balance line as plan_mismatch in preview and confirm", async () => {
    const elsewhere = Object.values(costingAccounts).map((code) => [code, "D2"]);
    await departments({ ...Object.fromEntries(elsewhere), [costingAccounts.workInProcess]: "D1" });
    await steps
      .master()
      .saveAccount("A", { ...clearing, code: "1990", name: "Department clearing" }, 0);
    await new DimensionService(env.store).save("A", {
      ...window,
      kind: "balance",
      code: "LEDGER",
      dimension: "DEPT",
      account: "1990",
    });
    const counts = await steps.counts();
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const shown = await http.preview(request);
      expect(shown).toEqual({
        status: "invalid",
        issues: [{ path: "plan", code: "plan_mismatch", reason: "balance" }],
      });
      const confirm = { ...request, fingerprint: "0".repeat(64) };
      expectFxError(await call("POST", http.url, confirm), 400, {
        reason: "plan_mismatch",
        path: "plan",
      });
    });
    expect(await steps.counts()).toEqual(counts);
  });

  it("snapshots an account's default dimensions exactly as the journal lines carry them", async () => {
    await departments({ [costingAccounts.workInProcess]: "D1" });
    await overApi(env, async (call) => {
      const http = costingHttp(call, "A");
      const created = await http.post(request);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      const { runId, journalId } = receiptOf(created.body);
      const run = (await call("GET", `${http.url}/${runId}`)).body as RunLines;
      const journal = (await call("GET", `/api/v1/journals/${journalId}?company=A`)).body as {
        entry: RunLines;
      };
      const dims = (lines: RunLines["lines"]) => lines.map((line) => line.dimensions);
      expect(dims(run.lines)).toEqual(dims(journal.entry.lines));
      expect(run.lines[0]?.dimensions).toMatchObject({ DEPT: "D1" });
    });
  });
});

type RunLines = { lines: { dimensions: Record<string, string | null> }[] };
const window = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
const clearing = {
  category: "ASSET",
  reportGroup: "otherAssets",
  normalSide: "DEBIT",
  purpose: "clearing",
  controlModule: null,
  contraOf: null,
  manualAllowed: false,
  active: true,
} as const;

/** A DEPT dimension with values D1 and D2 in company A, and each account's default value. */
async function departments(defaults: Record<string, string>) {
  const dimensions = new DimensionService(env.store);
  await dimensions.save("A", { ...window, kind: "dimension", code: "DEPT", name: "Department" });
  for (const code of ["D1", "D2"])
    await dimensions.save("A", { ...window, kind: "value", dimension: "DEPT", code, name: code });
  for (const [account, value] of Object.entries(defaults))
    await dimensions.save("A", {
      ...window,
      kind: "defaults",
      code: account,
      values: { DEPT: value },
    });
}
