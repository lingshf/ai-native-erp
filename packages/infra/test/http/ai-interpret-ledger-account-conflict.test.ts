import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  ledgerAccountBody,
  pinLedger,
  postMaterials,
} from "../support/ai-interpret-ledger-account.ts";
import { useCostingAi } from "../support/costing-posting-ai.ts";
import { changeCostingAccount } from "../support/costing-ledger-changes.ts";

// AI-25 `ledgerAccount` (D1088 ②) AC3: a changed account revision or a watermark past the latest is
// 409 `api.error.conflict` before the AI is asked; pinning again recovers.
const start = useCostingAi();

async function conflictOf(target: Awaited<ReturnType<typeof start>>["target"], body: object) {
  const response = await target.send("interpret", body);
  return { status: response.status, body: await response.json() };
}

it("AC3: renaming the account makes the old snapshot 409, without the AI; re-pinning succeeds", async () => {
  const { target, adapter } = await start();
  await postMaterials(target);
  const before = await pinLedger(target);
  await changeCostingAccount(target.store, "AI", "1403", { name: "原材料（改名）" });
  const stale = await conflictOf(target, ledgerAccountBody(before));
  expect(stale.status).toBe(409);
  expect(JSON.stringify(stale.body)).toContain("api.error.conflict");
  expect(adapter.calls).toEqual([]);
  const after = await pinLedger(target);
  expect(after.watermark).toBe(before.watermark);
  expect(after.accountRevision).toBeGreaterThan(before.accountRevision);
  await askInterpret(target, ledgerAccountBody(after));
  expect(adapter.calls.at(-1)?.context).toMatchObject({
    account: { code: "1403", name: "原材料（改名）" },
  });
});

it("AC3: a watermark past the latest is 409, without the AI", async () => {
  const { target, adapter } = await start();
  await postMaterials(target);
  const latest = await pinLedger(target);
  const ahead = await conflictOf(
    target,
    ledgerAccountBody({ ...latest, watermark: latest.watermark + 1 }),
  );
  expect(ahead.status).toBe(409);
  expect(JSON.stringify(ahead.body)).toContain("api.error.conflict");
  expect(adapter.calls).toEqual([]);
});

it("404s an unknown account or month, without the AI", async () => {
  const { target, adapter } = await start();
  await postMaterials(target);
  const snapshot = await pinLedger(target);
  expect(
    (await target.send("interpret", ledgerAccountBody(snapshot, { account: "9998" }))).status,
  ).toBe(404);
  expect(
    (await target.send("interpret", ledgerAccountBody(snapshot, {}, { month: "2031-01" }))).status,
  ).toBe(404);
  expect(adapter.calls).toEqual([]);
});
