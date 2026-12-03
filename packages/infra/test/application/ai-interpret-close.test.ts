import { interpretInstruction } from "@erp/core/application";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { seedMonthly } from "../support/close-checklist.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// AI-09 (AI epic §2.1 AI-09 row, D867) ACs 2, 4 and 5 on fixture M: only the listed keys leave and
// never a link, the demo orders the steps from the checklist sent, and interpreting writes nothing
// (aiHttpFixture: all-table hash + total_changes()).
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

async function start(provider: "demo" | "copilot") {
  tracking = trackSqliteConnections();
  const copilot = copilotPort("Synthetic interpretation.");
  const recorded = recordingPort(provider === "demo" ? new DemoAiAdapter() : copilot.port);
  fixture = await aiHttpFixture(recorded.port, provider);
  const monthly = await seedMonthly(fixture);
  return { target: fixture, recorded, copilot, monthly };
}

const closeBody = (overrides: object = {}) => ({
  company: "M",
  month: "2026-02",
  scope: { kind: "close" },
  teaching: false,
  language: "zh",
  ...overrides,
});
const sent = {
  mode: "interpret",
  prompt: "",
  instruction: interpretInstruction(false, "close"),
  context: {
    scope: "close",
    teaching: false,
    language: "zh",
    month: "2026-02",
    status: "open",
    checklist: [
      { key: "priorPeriods", count: 1, earliestPrior: "2026-01" },
      { key: "drafts", count: 2 },
      { key: "queue", count: 1 },
    ],
  },
};

it("sends exactly the §2.1 keys, at most 3 rows and no link, without writing (AC2, AC5)", async () => {
  const { target, recorded, copilot } = await start("copilot");
  await expectNoWritesTo(target.filename, async () => {
    expect(await askInterpret(target, closeBody())).toMatchObject({ status: "answer" });
  });
  expect(recorded.calls.at(-1)).toEqual(sent);
  expect(copilot.payload()).toEqual(sent);
  const serialized = JSON.stringify(copilot.payload());
  for (const path of ["/journals", "/events", "/period-close", "href"])
    expect(serialized).not.toContain(path);
}, 60_000);

it("sends an empty checklist once nothing blocks", async () => {
  const { target, recorded } = await start("copilot");
  await askInterpret(target, closeBody({ month: "2026-01" }));
  expect(recorded.calls.at(-1)?.context).toMatchObject({ month: "2026-01", checklist: [] });
}, 60_000);

const demoCases = {
  zh: {
    text: "先结 2026-01，再处理 2 张草稿，最后处理 1 条队列事件。",
    principles: "会计原理",
    empty: "没有阻断，可以结账。",
  },
  en: {
    text: "First close 2026-01, then resolve 2 journal drafts, and finally resolve 1 queue event.",
    principles: "Accounting principles",
    empty: "Nothing blocks the close",
  },
} as const;

for (const language of ["zh", "en"] as const)
  it(`demo (${language}) orders the steps from the checklist sent (AC4)`, async () => {
    const { target } = await start("demo");
    const expected = demoCases[language];
    const answer = await askInterpret(target, closeBody({ language, teaching: true }));
    if (answer.status !== "answer") throw new Error("close was not answered");
    expect(answer.text).toContain(expected.text);
    expect(answer.text).toContain(expected.principles);
    const empty = await askInterpret(target, closeBody({ language, month: "2026-01" }));
    if (empty.status !== "answer") throw new Error("empty close was not answered");
    expect(empty.text).toContain(expected.empty);
    expect(empty.text).not.toContain(expected.principles);
  }, 60_000);
