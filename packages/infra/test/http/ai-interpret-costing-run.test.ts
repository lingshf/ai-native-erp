import { interpretInstruction } from "@erp/core/application";
import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { costingAiBody, useCostingAi } from "../support/costing-posting-ai.ts";
import { costingRequest } from "../support/costing-posting-ledger.ts";
import { costingRunSteps, runBody } from "../support/costing-run-ai.ts";

// AI-22 `costingRun` (D1067) AC1, AC2, AC4: a recorded run is read by id, sends the costingPosting
// whitelist plus `reversed`, refuses bad targets without the AI and never writes.
const start = useCostingAi();
type Started = Awaited<ReturnType<typeof start>>;

/** The context the AI received for `body`, read from the adapter's last call. */
async function sentFor({ target, adapter }: Started, body: object) {
  await askInterpret(target, body);
  const call = adapter.calls.at(-1);
  return call?.context as Record<string, unknown>;
}

it("AC1: rejects a malformed, unknown or off-month run with 400/404, without the AI", async () => {
  const { target, adapter } = await start();
  const runId = await costingRunSteps(target).post(costingRequest());
  const status = async (body: object) => (await target.send("interpret", body)).status;
  expect(await status(runBody("not-a-run"))).toBe(400);
  expect(
    await status({ ...runBody(runId), scope: { kind: "costingRun", runId, inputs: {} } }),
  ).toBe(400);
  expect(await status(runBody("00000000-0000-4000-8000-000000000000"))).toBe(404);
  expect(await status(runBody(runId, { month: "2026-10" }))).toBe(400);
  expect(adapter.calls).toEqual([]);
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode} AC2: sends the costingPosting context plus reversed, without writing`, async () => {
    const started = await start(mode);
    const { target, adapter } = started;
    const posted = await sentFor(started, costingAiBody());
    const runId = await costingRunSteps(target).post(costingRequest());
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, runBody(runId));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        expect(result.text).toContain("已入账");
      }
    });
    const call = adapter.calls.at(-1);
    expect(call?.instruction).toBe(interpretInstruction(true, "costingRun"));
    expect(call?.context).toStrictEqual({ ...posted, scope: "costingRun", reversed: false });
    if ("sent" in adapter) expect(adapter.sent()).toEqual(call);
    const wire = JSON.stringify(call?.context);
    for (const hidden of [runId, "1410", "在产品", "JC-2026-11", "2026-11-30", "AI"])
      expect(wire).not.toContain(hidden);
  }, 60_000);

it("AC2: a reversed run keeps its recorded lines and says reversed: true", async () => {
  const started = await start();
  const steps = costingRunSteps(started.target);
  const runId = await steps.post(costingRequest());
  const recorded = await sentFor(started, runBody(runId));
  await steps.reverse(runId);
  const reversed = await sentFor(started, runBody(runId));
  expect(reversed).toStrictEqual({ ...recorded, reversed: true });
  expect(Object.keys(reversed).at(-1)).toBe("reversed");
});

it("AC2: follows the request's teaching and language, like costingPosting", async () => {
  const started = await start();
  const runId = await costingRunSteps(started.target).post(costingRequest());
  const choice = { teaching: false, language: "en" };
  const posted = await sentFor(started, { ...costingAiBody(), ...choice });
  const run = await sentFor(started, runBody(runId, choice));
  expect(run).toStrictEqual({ ...posted, scope: "costingRun", reversed: false });
  expect(started.adapter.calls.at(-1)?.instruction).toBe(interpretInstruction(false, "costingRun"));
});
