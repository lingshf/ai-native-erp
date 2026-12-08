import { interpretInstruction } from "@erp/core/application";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  costingRequest,
  processRequest,
  saveRoleAccounts,
} from "../support/costing-posting-ledger.ts";

// GL-COST-01 `costingPosting` (D1051) AC8: the server recomputes the preview and sends only the
// whitelisted keys; an invalid preview is refused without the AI. MA-15's figures are hand constants.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const modes = {
  demo() {
    return { ...recordingPort(new DemoAiAdapter()), provider: "demo" as const };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};
async function start(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  await saveRoleAccounts(fixture.master, "AI");
  return { target: fixture, adapter };
}
const body = (inputs: object = costingRequest(), question?: string) => ({
  company: "AI",
  month: "2026-11",
  scope: { kind: "costingPosting", inputs },
  teaching: true,
  language: "zh",
  ...(question ? { question } : {}),
});

const line = (side: "debit" | "credit", amount: string, category: string) => ({
  side,
  amount,
  category,
});
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "costingPosting"),
  context: {
    scope: "costingPosting",
    teaching: true,
    language: "zh",
    currency: "CNY",
    sourceType: "jobCosting",
    period: "2026-11",
    jobCount: 3,
    amounts: {
      directMaterials: "80000.00",
      directLabour: "41000.00",
      appliedOverhead: "61500.00",
      actualOverhead: "63500.00",
      overheadDifference: "2000.00",
      differenceEffect: "under",
      workInProcess: "42000.00",
      finishedGoods: "40500.00",
      costOfGoodsSold: "100000.00",
      adjustedCostOfGoodsSold: "102000.00",
    },
    lines: [
      line("debit", "42000.00", "ASSET"),
      line("debit", "40500.00", "ASSET"),
      line("debit", "102000.00", "EXPENSE"),
      line("credit", "80000.00", "ASSET"),
      line("credit", "41000.00", "LIABILITY"),
      line("credit", "63500.00", "EXPENSE"),
    ],
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: costingPosting sends exactly the whitelisted keys, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, "差额为什么进销售成本？"));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["2000.00", "102000.00", "少分配", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("差额为什么进销售成本？")]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("差额为什么进销售成本？"));
    const sent = adapter.calls[0]?.context as Record<string, unknown> | undefined;
    expect(Object.keys(sent ?? {})).toEqual([
      "scope",
      "teaching",
      "language",
      "currency",
      "sourceType",
      "period",
      "jobCount",
      "amounts",
      "lines",
    ]);
    expect(Object.keys((sent?.amounts ?? {}) as object)).toEqual([
      "directMaterials",
      "directLabour",
      "appliedOverhead",
      "actualOverhead",
      "overheadDifference",
      "differenceEffect",
      "workInProcess",
      "finishedGoods",
      "costOfGoodsSold",
      "adjustedCostOfGoodsSold",
    ]);
    for (const each of (sent?.lines ?? []) as object[])
      expect(Object.keys(each)).toEqual(["side", "amount", "category"]);
    const wire = JSON.stringify(sent);
    for (const hidden of ["1410", "在产品", "JC-2026-11", "2026-11-30", "AI", "inventory"])
      expect(wire).not.toContain(hidden);
  }, 60_000);

it("costingPosting refuses an invalid preview with a 200 listing its issues, without the AI", async () => {
  const { target, adapter } = await start();
  const control = costingRequest({
    accounts: { ...costingRequest().accounts, workInProcess: "1310" },
  });
  const response = await target.send("interpret", body(control));
  expect(response.status).toBe(200);
  expect(await response.json()).toStrictEqual({
    status: "invalid",
    issues: [{ path: ["accounts", "workInProcess"], code: "account_control" }],
  });
  expect(adapter.calls).toEqual([]);
});

it("costingPosting rejects a malformed preview body with a 400, without the AI", async () => {
  const { target, adapter } = await start();
  const { sourceRef: _left, ...missing } = costingRequest();
  for (const sent of [missing, { ...costingRequest(), note: "x" }])
    expect((await target.send("interpret", body(sent))).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

// GL-COST-02 `costingPosting` (D1057 ⑥) AC8: process costing adds `method`, non-monetary metadata,
// in place of the job count; its eight amounts are MA-8 FIFO's figures as hand constants.
const processExpected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "costingPosting"),
  context: {
    scope: "costingPosting",
    teaching: true,
    language: "zh",
    currency: "CNY",
    sourceType: "processCosting",
    period: "2026-11",
    method: "fifo",
    amounts: {
      openingWip: "5480.00",
      currentMaterials: "26000.00",
      currentConversion: "23000.00",
      totalCost: "54480.00",
      completed: "43680.00",
      endingWip: "10800.00",
      postedEndingWip: "10800.00",
      roundingAdjustment: "0.00",
    },
    lines: [
      line("debit", "43680.00", "ASSET"),
      line("debit", "5320.00", "ASSET"),
      line("credit", "26000.00", "ASSET"),
      line("credit", "23000.00", "EXPENSE"),
    ],
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: process costingPosting sends exactly its whitelisted keys, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(processRequest(), "在产品为什么借记？"));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["43680.00", "10800.00", "先进先出"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([processExpected("在产品为什么借记？")]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(processExpected("在产品为什么借记？"));
    const wire = JSON.stringify(adapter.calls[0]?.context);
    for (const hidden of ["1410", "PC-2026-11", "2026-11-30", "openingUnits", "equivalent", "900"])
      expect(wire).not.toContain(hidden);
  }, 60_000);

it("process costingPosting refuses a method that does not apply, without the AI", async () => {
  const { target, adapter } = await start();
  const inputs = { ...processRequest().inputs, unitsCompleted: "150" };
  const response = await target.send("interpret", body(processRequest({ inputs })));
  expect(await response.json()).toStrictEqual({
    status: "invalid",
    issues: [{ path: ["method"], code: "method_not_applicable" }],
  });
  expect(adapter.calls).toEqual([]);
});

it("a posted PROCCOST journal reads back to journalEntry with its module", async () => {
  const { target, adapter } = await start();
  const url = `${target.base}/api/v1/companies/AI/costing-postings`;
  const send = (path: string, sent: unknown) =>
    fetch(`${url}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(sent),
    }).then((reply) => reply.json());
  const { fingerprint } = await send("/preview", processRequest());
  const { journalId } = await send("", { ...processRequest(), fingerprint });
  const scope = { kind: "journalEntry", journalId };
  const asked = { company: "AI", month: "2026-11", scope, teaching: false, language: "zh" };
  const result = await askInterpret(target, asked);
  expect(result.status === "answer" && result.text).toContain("分步法成本过账");
  expect(adapter.calls[0]?.context).toMatchObject({ entry: { module: "PROCCOST" } });
}, 60_000);
