import { afterEach, beforeEach, expect, it } from "vitest";
import type { AiPort } from "@erp/core/application";
import {
  aiDemoExamples,
  aiDraftResultSchema,
  aiExplainResultSchema,
  errorSchema,
} from "@erp/core/contracts";
import { CopilotAiAdapter } from "../../src/copilot-ai.ts";
import { DemoAiAdapter, demoAnswer } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import {
  snapshotCompanyDb,
  trackSqliteConnections,
  writesBetween,
} from "../support/company-db-snapshot.ts";
import { fakeCopilotRuntime } from "../support/copilot-runtime-fake.ts";

let tracker: ReturnType<typeof trackSqliteConnections>;
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
beforeEach(() => {
  tracker = trackSqliteConnections();
});
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  tracker.stop();
});

const rent = (language: "zh" | "en") => ({
  company: "AI",
  month: "2026-01",
  prompt: aiDemoExamples[language][0],
});

/** D832: every AI round trip leaves the company database byte-identical and untouched. */
async function expectNoWrites(work: () => Promise<void>) {
  const target = fixture;
  if (!target) throw new Error("fixture");
  const before = snapshotCompanyDb(target.filename);
  expect(before.changes.size).toBeGreaterThan(0);
  await work();
  expect(writesBetween(before, snapshotCompanyDb(target.filename))).toEqual({
    contentChanged: false,
    connectionsWithChanges: 0,
  });
}

it("demo drafts a previewed candidate, lists examples for other prompts and explains, writing nothing", async () => {
  const demo = await aiHttpFixture(new DemoAiAdapter(), "demo");
  fixture = demo;
  await expectNoWrites(async () => {
    const candidate = aiDraftResultSchema.parse(
      await (await demo.send("draft", rent("zh"))).json(),
    );
    expect(candidate).toMatchObject({
      status: "candidate",
      draft: {
        date: "2026-01-01",
        memo: "演示：现金支付本月房租",
        lines: [
          { account: "5000", debit: "3000", credit: "0" },
          { account: "1000", debit: "0", credit: "3000" },
        ],
      },
    });
    const again = aiDraftResultSchema.parse(await (await demo.send("draft", rent("zh"))).json());
    expect({ ...again.draft, id: "", sourceRef: "" }).toEqual({
      ...candidate.draft,
      id: "",
      sourceRef: "",
    });
    const unknown = aiDraftResultSchema.parse(
      await (await demo.send("draft", { ...rent("en"), prompt: "Book payroll" })).json(),
    );
    expect(unknown).toEqual({
      status: "invalid",
      draft: null,
      rationale: `Demo mode only supports these examples: ${aiDemoExamples.en.join("; ")}`,
      issues: [{ path: "candidate", messageKey: "api.error.ai.candidate" }],
    });
    const text = aiExplainResultSchema.parse(await (await demo.send("explain", rent("en"))).json());
    expect(text.text).toMatch(/^Demo explanation: paying rent/);
  });
  const status = await fetch(`${demo.base}/api/v1/ai/status`);
  expect(await status.json()).toEqual({ provider: "demo", modes: ["draft", "explain", "intent"] });
});

it("returns 409 to a second demo request while the first is still running", async () => {
  let release = () => {};
  let started = () => {};
  const running = new Promise<void>((resolve) => (started = resolve));
  const adapter = new DemoAiAdapter({
    pause: () =>
      new Promise<void>((resolve) => {
        release = resolve;
        started();
      }),
  });
  const demo = await aiHttpFixture(adapter, "demo");
  fixture = demo;
  const first = demo.send("draft", rent("en"));
  await running;
  const second = await demo.send("draft", rent("en"));
  expect(second.status).toBe(409);
  expect(errorSchema.parse(await second.json()).messageKey).toBe("api.error.ai.busy");
  release();
  expect(aiDraftResultSchema.parse(await (await first).json()).status).toBe("candidate");
});

it("copilot mode reads the same context and writes nothing either", async () => {
  const proposal = demoAnswer({
    mode: "draft",
    prompt: aiDemoExamples.en[1],
    context: { period: { month: "2026-01" } } as Parameters<AiPort["complete"]>[0]["context"],
  });
  const fake = fakeCopilotRuntime("explicit-model", proposal);
  const port = new CopilotAiAdapter({ model: "explicit-model", clientFactory: () => fake.runtime });
  const copilot = await aiHttpFixture(port, "copilot");
  fixture = copilot;
  await expectNoWrites(async () => {
    const result = aiDraftResultSchema.parse(
      await (await copilot.send("draft", rent("en"))).json(),
    );
    expect(result.status).toBe("candidate");
    expect((await copilot.send("explain", rent("en"))).status).toBe(200);
  });
  expect(await (await fetch(`${copilot.base}/api/v1/ai/status`)).json()).toEqual({
    provider: "copilot",
    modes: ["draft", "explain", "intent"],
  });
});
