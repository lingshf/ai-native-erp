import { interpretInstruction } from "@erp/core/application";
import { expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import {
  costingAiBody as body,
  costingAiLine as line,
  useCostingAi,
} from "../support/costing-posting-ai.ts";
import { activityRequest, withActivity } from "../support/costing-posting-activity.ts";

// GL-COST-03 `costingPosting` (D1060 §7) AC8, AC9: activity costing sends three amounts and the lines
// only, no product, activity, driver or account; MA-7's figures are hand constants. The job and process
// key sets stay as `ai-interpret-costing-posting.test.ts` asserts them.
const start = useCostingAi();
const request = activityRequest();

const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "costingPosting"),
  context: {
    scope: "costingPosting",
    teaching: true,
    language: "zh",
    currency: "CNY",
    sourceType: "activityCosting",
    period: "2026-11",
    amounts: { totalCost: "100000.00", allocatedShown: "100000.00", roundingAdjustment: "0.00" },
    lines: [
      line("debit", "100000.00", "ASSET"),
      line("credit", "30000.00", "EXPENSE"),
      line("credit", "20000.00", "EXPENSE"),
      line("credit", "50000.00", "EXPENSE"),
    ],
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: activity costingPosting sends exactly its whitelisted keys, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(request, "为什么按作业分别贷记？"));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["100000.00", "作业成本库", "与入账合计相等"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected("为什么按作业分别贷记？")]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("为什么按作业分别贷记？"));
    const sent = adapter.calls[0]?.context as Record<string, unknown> | undefined;
    expect(Object.keys(sent ?? {})).toEqual([
      "scope",
      "teaching",
      "language",
      "currency",
      "sourceType",
      "period",
      "amounts",
      "lines",
    ]);
    expect(Object.keys((sent?.amounts ?? {}) as object)).toEqual([
      "totalCost",
      "allocatedShown",
      "roundingAdjustment",
    ]);
    for (const each of (sent?.lines ?? []) as object[])
      expect(Object.keys(each)).toEqual(["side", "amount", "category"]);
    const wire = JSON.stringify(sent);
    const hidden = ["1410", "5101", "ABC-2026-11", "2026-11-30", "标准款", "生产准备", "准备次数"];
    for (const each of [...hidden, "58000.00", "1000.00", "method"])
      expect(wire).not.toContain(each);
  }, 60_000);

it("activity costingPosting refuses input and pool problems with a 200, without the AI", async () => {
  const { target, adapter } = await start();
  const cases = [
    [
      activityRequest({ inputs: withActivity(0, { usage: ["0", "0"] }) }),
      [{ path: ["inputs"], code: "zero_driver_total" }],
    ],
    [
      activityRequest({ accounts: { workInProcess: "1410", pools: ["5101"] } }),
      [{ path: ["accounts", "pools"], code: "pool_count_mismatch" }],
    ],
  ] as const;
  for (const [sent, issues] of cases) {
    const response = await target.send("interpret", body(sent));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "invalid", issues });
  }
  expect(adapter.calls).toEqual([]);
});

it("a posted ABCCOST journal reads back to journalEntry with its module", async () => {
  const { target, adapter } = await start();
  const url = `${target.base}/api/v1/companies/AI/costing-postings`;
  const send = (path: string, sent: unknown) =>
    fetch(`${url}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(sent),
    }).then((reply) => reply.json());
  const { fingerprint } = await send("/preview", request);
  const { journalId } = await send("", { ...request, fingerprint });
  const scope = { kind: "journalEntry", journalId };
  const asked = { company: "AI", month: "2026-11", scope, teaching: false, language: "zh" };
  const result = await askInterpret(target, asked);
  expect(result.status === "answer" && result.text).toContain("作业成本法成本过账");
  expect(adapter.calls[0]?.context).toMatchObject({ entry: { module: "ABCCOST" } });
}, 60_000);
