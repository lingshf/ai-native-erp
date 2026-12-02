// FAMA-08 (D861) AC5/AC7: `budget-draft` sends exactly the AI epic §2.1 "FAMA-08 预算起草" row, is
// bounded before any call, checks the reply with the PUT rules all or nothing, and writes nothing.
import { afterEach, expect, it } from "vitest";
import type { AiPort } from "@erp/core/application";
import { aiBudgetDraftResultSchema } from "@erp/core/contracts/management-accounting";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture, holdable } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { step } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { httpCall, postStep } from "../support/textbook-http.ts";

let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const sentence = "按上月实际，收入增长 10%，费用持平";
const body = (overrides: object = {}) => ({
  company: "AI",
  month: "2026-02",
  prompt: ` ${sentence}。 `,
  ...overrides,
});
const expense = (code: string, name: string) => ({
  code,
  name,
  category: "EXPENSE" as const,
  reportGroup: "operatingExpense" as const,
  normalSide: "DEBIT" as const,
  purpose: "general" as const,
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
});

/** January: 5,000 cash revenue and 3,000 rent; February already budgets 100 of wages. */
async function start(port: AiPort, provider: "copilot" | "demo" = "demo") {
  tracking = trackSqliteConnections();
  fixture = await aiHttpFixture(port, provider);
  const call = httpCall(fixture.base);
  await postStep(call, "AI", step("REV", "2026-01-15", "1000", "4000", "5000.00"));
  await postStep(call, "AI", step("RENT", "2026-01-20", "5000", "1000", "3000.00"));
  await call("PUT", "/api/v1/ma/budgets", {
    company: "AI",
    month: "2026-02",
    revision: 0,
    rows: [{ account: "5100", amount: "100" }],
  });
  return fixture;
}
async function draft(target: NonNullable<typeof fixture>, request: object = body()) {
  const response = await target.send("budget-draft", request);
  expect(response.status).toBe(200);
  return aiBudgetDraftResultSchema.parse(await response.json());
}

/** Hand-written from the §2.1 row: month, and per budgetable account code, name, group, net, budget. */
const expected: AiCall = {
  mode: "budget-draft",
  prompt: `${sentence}。`,
  context: {
    month: "2026-02",
    accounts: [
      {
        code: "4000",
        name: "服务收入 / Service revenue",
        reportGroup: "sales",
        previousNet: "5000.00",
      },
      {
        code: "5000",
        name: "租金费用 / Rent expense",
        reportGroup: "operatingExpense",
        previousNet: "3000.00",
      },
      {
        code: "5100",
        name: "工资费用 / Wages expense",
        reportGroup: "operatingExpense",
        previousNet: "0.00",
        budget: "100.00",
      },
    ],
  },
};

it("demo: sends exactly the §2.1 row and returns the MA-4 rule's candidate without writing", async () => {
  const recorded = recordingPort(new DemoAiAdapter());
  const target = await start(recorded.port);
  await expectNoWritesTo(target.filename, async () => {
    expect(await draft(target)).toEqual({
      status: "candidate",
      rows: [
        { account: "4000", amount: "5500.00" },
        { account: "5000", amount: "3000.00" },
        { account: "5100", amount: "0.00" },
      ],
      explanation: expect.stringMatching(/^演示候选/u),
    });
    expect(await draft(target, body({ prompt: "收入增长 20%" }))).toMatchObject({
      status: "unsupported",
    });
  });
  expect(recorded.calls[0]).toEqual(expected);
});

it("copilot: the serialized payload is the same row, and the reply is checked", async () => {
  const reply = { kind: "budget", rows: [{ account: "4000", amount: "6000" }] };
  const copilot = copilotPort(JSON.stringify(reply));
  const target = await start(copilot.port, "copilot");
  expect(await draft(target)).toEqual({
    status: "candidate",
    rows: [{ account: "4000", amount: "6000.00" }],
  });
  expect(copilot.payload()).toEqual(expected);
});

it("rejects a foreign account, a negative or malformed amount, or an unparsable reply as a whole", async () => {
  let answer = "";
  const recorded = recordingPort({ complete: async () => answer });
  const target = await start(recorded.port);
  const replies: [unknown, { path: (string | number)[]; code: string }[]][] = [
    [
      {
        kind: "budget",
        rows: [
          { account: "4000", amount: "1" },
          { account: "1000", amount: "1" },
        ],
      },
      [{ path: ["rows", 1, "account"], code: "not_budget_account" }],
    ],
    [
      { kind: "budget", rows: [{ account: "4000", amount: "-1" }] },
      [{ path: ["rows", 0, "amount"], code: "amount" }],
    ],
    [
      { kind: "budget", rows: [{ account: "4000", amount: "1.001" }] },
      [{ path: ["rows", 0, "amount"], code: "amount" }],
    ],
    [
      { kind: "budget", rows: [{ account: "4000", amount: "1", note: "x" }] },
      [{ path: [], code: "invalid" }],
    ],
  ];
  for (const [value, issues] of replies) {
    answer = JSON.stringify(value);
    expect(await draft(target), answer).toEqual({ status: "invalid", issues });
  }
  answer = "not json";
  expect(await draft(target)).toEqual({
    status: "invalid",
    issues: [{ path: [], code: "invalid" }],
  });
  expect(recorded.calls).toHaveLength(replies.length + 1);
});

it("bounds the request: 501 characters or bad groups are 400, over 200 accounts or 64 KB is invalid, before any call", async () => {
  const recorded = recordingPort(new DemoAiAdapter());
  const target = await start(recorded.port);
  for (const request of [
    body({ prompt: "预".repeat(501) }),
    body({ prompt: " " }),
    body({ reportGroups: [] }),
    body({ reportGroups: ["cash"] }),
    body({ reportGroups: ["sales", "sales"] }),
  ])
    expect((await target.send("budget-draft", request)).status, JSON.stringify(request)).toBe(400);
  expect((await target.send("budget-draft", body({ prompt: "预".repeat(500) }))).status).toBe(200);
  const calls = recorded.calls.length;
  const codes = Array.from({ length: 198 }, (_, index) => `6${String(index).padStart(3, "0")}`);
  for (const code of codes)
    await target.master.saveAccount("AI", expense(code, "费".repeat(80)), 0);
  const rows = codes.map((account) => ({ account, amount: "99999999999.99" }));
  await httpCall(target.base)("PUT", "/api/v1/ma/budgets", {
    company: "AI",
    month: "2026-02",
    revision: 1,
    rows,
  });
  expect(await draft(target)).toEqual({
    status: "invalid",
    issues: [{ path: ["reportGroups"], code: "too_many_accounts" }],
  });
  expect(await draft(target, body({ reportGroups: ["operatingExpense"] }))).toEqual({
    status: "invalid",
    issues: [{ path: [], code: "scope_too_large" }],
  });
  expect(recorded.calls).toHaveLength(calls);
  expect(await draft(target, body({ reportGroups: ["sales"] }))).toMatchObject({
    status: "candidate",
    rows: [{ account: "4000", amount: "5500.00" }],
  });
}, 60_000);

it("drafts January from an empty December, and a second concurrent AI request is busy", async () => {
  const held = holdable();
  const target = await start(held.adapter);
  expect(await draft(target, body({ month: "2026-01" }))).toMatchObject({
    status: "candidate",
    rows: [
      { account: "4000", amount: "0.00" },
      { account: "5000", amount: "0.00" },
      { account: "5100", amount: "0.00" },
    ],
  });
  const started = held.holdNext();
  const first = target.send("budget-draft", body());
  await started;
  const second = await target.send("budget-draft", body());
  expect(second.status).toBe(409);
  expect(await second.json()).toMatchObject({ code: "AI_BUSY" });
  held.release();
  expect((await first).status).toBe(200);
});
